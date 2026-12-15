import { majorAmount } from "@/features/catalog/domain/money";
import { z } from "zod";
import { queryGatewayOrder } from "@/infrastructure/payments/gateway-order";
import { and, eq, sql } from "drizzle-orm";

import { getAdminDatabase } from "@/infrastructure/database/client";
import {
  cartItems,
  carts,
  deliveries,
  deliveryEvents,
  orderItems,
  orders,
  paymentEvents,
  payments,
  productVariants,
} from "@/infrastructure/database/schema";
import { queryWebCheckoutSession } from "@/infrastructure/payments/placetopay-client";

export type ReconciledOrder = {
  initial?: string;
  method?: string;
  providerId?: number | null;
  resume?: string;
  review?: boolean;
  orderId: string;
  reference: string;
  orderStatus: string;
  paymentStatus: string;
  message: string;
};

export async function reconcileGuestOrder(
  orderId: string,
): Promise<ReconciledOrder> {
  const { database } = await getAdminDatabase();
  const [record] = await database
    .select({
      orderId: orders.id,
      reference: orders.reference,
      orderStatus: orders.status,
      paymentId: payments.id,
      paymentStatus: payments.status,
      requestId: payments.requestId,
      provider: payments.provider,
      internalReference: payments.internalReference,
      flow: payments.flow,
      amount: payments.amountMinor,
      currency: payments.currency,
      response: payments.redactedResponse,
      guestHandleHash: orders.guestHandleHash,
      ownerId: orders.ownerId,
    })
    .from(orders)
    .innerJoin(payments, eq(payments.orderId, orders.id))
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!record || record.flow === "membership_subscription")
    throw new Error("Payment was not found");
  const gateway = record.provider === "placetopay_gateway";
  const base = {
    orderId,
    reference: record.reference,
    orderStatus: record.orderStatus,
    paymentStatus: record.paymentStatus,
    initial: gateway
      ? (record.response as { status?: { status?: string } })?.status?.status
      : undefined,
    method: gateway ? "API Gateway" : "WebCheckout",
    providerId: gateway ? record.internalReference : record.requestId,
  };
  if (record.paymentStatus !== "pending") return { ...base, message: "" };
  const expected = {
    reference: record.reference,
    amount: {
      currency: record.currency,
      total: majorAmount(record.amount, record.currency),
    },
  };
  let status;
  let id = record.internalReference;
  try {
    if (gateway) {
      const result = await queryGatewayOrder(expected, id);
      status = result.status;
      id = result.internalReference;
    } else {
      if (!record.requestId) return { ...base, message: "" };
      const session = await queryWebCheckoutSession(record.requestId);
      const request = z
        .object({
          payment: z.object({
            reference: z.string(),
            amount: z.object({ currency: z.string(), total: z.number() }),
          }),
        })
        .parse(session.request);
      if (
        session.requestId !== record.requestId ||
        request.payment.reference !== expected.reference ||
        request.payment.amount.currency !== expected.amount.currency ||
        request.payment.amount.total !== expected.amount.total
      )
        throw new Error("Payment mismatch");
      status = session.status;
    }
  } catch {
    return { ...base, message: "" };
  }
  const sessionStatus = status.status.toUpperCase();
  const resolvedStatus =
    sessionStatus === "APPROVED"
      ? "approved"
      : sessionStatus === "REJECTED"
        ? "rejected"
        : sessionStatus === "FAILED"
          ? "failed"
          : "pending";
  const applied = await database.transaction(async (transaction) => {
    const [current] = await transaction
      .select({ status: payments.status })
      .from(payments)
      .where(eq(payments.id, record.paymentId))
      .for("update");
    if (!current || current.status !== "pending") return false;
    if (gateway && !record.internalReference)
      await transaction
        .update(payments)
        .set({ internalReference: id })
        .where(eq(payments.id, record.paymentId));

    const itemRows = await transaction
      .select({
        variantId: orderItems.variantId,
        quantity: orderItems.quantity,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, record.orderId));

    if (sessionStatus === "APPROVED") {
      for (const item of itemRows) {
        await transaction
          .update(productVariants)
          .set({
            stockAvailable: sql`${productVariants.stockAvailable} - ${item.quantity}`,
            stockReserved: sql`${productVariants.stockReserved} - ${item.quantity}`,
            updatedAt: new Date(),
          })
          .where(eq(productVariants.id, item.variantId));
      }
      await transaction
        .update(orders)
        .set({ status: "paid", updatedAt: new Date() })
        .where(eq(orders.id, record.orderId));
      await transaction
        .update(payments)
        .set({
          status: "approved",
          reason: status.reason,
          providerMessage: status.message,
          updatedAt: new Date(),
        })
        .where(eq(payments.id, record.paymentId));
      const [delivery] = await transaction
        .insert(deliveries)
        .values({
          orderId: record.orderId,
          ownerId: record.ownerId,
          status: "paid",
          etaAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
          estimatedDays: 5,
          elapsedDays: 0,
        })
        .onConflictDoNothing()
        .returning({ id: deliveries.id });
      if (delivery) {
        await transaction.insert(deliveryEvents).values({
          deliveryId: delivery.id,
          ownerId: record.ownerId,
          status: "paid",
          titleEs: "Pago confirmado",
          titleEn: "Payment confirmed",
          detailEs: "Estamos preparando tu pedido.",
          detailEn: "We are preparing your order.",
          simulated: false,
          sequenceNo: 0,
        });
      }
      if (record.guestHandleHash) {
        const [cart] = await transaction
          .select({ id: carts.id })
          .from(carts)
          .where(eq(carts.guestHandleHash, record.guestHandleHash))
          .limit(1);
        if (cart)
          for (const item of itemRows) {
            const condition = and(
              eq(cartItems.cartId, cart.id),
              eq(cartItems.variantId, item.variantId),
            );
            const [line] = await transaction
              .select()
              .from(cartItems)
              .where(condition)
              .for("update");
            if (!line) continue;
            if (line.quantity <= item.quantity)
              await transaction.delete(cartItems).where(condition);
            else
              await transaction
                .update(cartItems)
                .set({ quantity: line.quantity - item.quantity })
                .where(condition);
          }
      }
    } else if (["REJECTED", "FAILED"].includes(sessionStatus)) {
      for (const item of itemRows) {
        await transaction
          .update(productVariants)
          .set({
            stockReserved: sql`${productVariants.stockReserved} - ${item.quantity}`,
            updatedAt: new Date(),
          })
          .where(eq(productVariants.id, item.variantId));
      }
      await transaction
        .update(orders)
        .set({
          status: sessionStatus === "FAILED" ? "failed" : "cancelled",
          updatedAt: new Date(),
        })
        .where(eq(orders.id, record.orderId));
      await transaction
        .update(payments)
        .set({
          status: sessionStatus === "FAILED" ? "failed" : "rejected",
          reason: status.reason,
          providerMessage: status.message,
          updatedAt: new Date(),
        })
        .where(eq(payments.id, record.paymentId));
    }

    await transaction.insert(paymentEvents).values({
      paymentId: record.paymentId,
      eventType: gateway ? "gateway_queried" : "session_queried",
      previousStatus: "pending",
      nextStatus: resolvedStatus,
      source: "query",
      payload: {
        sessionStatus,
        reason: status.reason,
        message: status.message,
      },
    });
    return true;
  });
  if (!applied) return reconcileGuestOrder(orderId);
  const resume = (record.response as { processUrl?: string })?.processUrl;
  return {
    ...base,
    providerId: gateway ? id : record.requestId,
    orderStatus:
      resolvedStatus === "approved"
        ? "paid"
        : resolvedStatus === "rejected"
          ? "cancelled"
          : resolvedStatus === "failed"
            ? "failed"
            : "payment_pending",
    paymentStatus: resolvedStatus,
    message: status.message,
    review: ["PARTIAL_EXPIRED", "APPROVED_PARTIAL"].includes(sessionStatus),
    resume: sessionStatus === "PENDING" && !gateway ? resume : undefined,
  };
}
