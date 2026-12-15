import { eq, sql } from "drizzle-orm";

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
  orderId: string;
  reference: string;
  orderStatus: string;
  paymentStatus: string;
  message: string;
};

export async function reconcileGuestOrder(orderId: string): Promise<ReconciledOrder> {
  const { database } = await getAdminDatabase();
  const [record] = await database
    .select({
      orderId: orders.id,
      reference: orders.reference,
      orderStatus: orders.status,
      paymentId: payments.id,
      paymentStatus: payments.status,
      requestId: payments.requestId,
      guestHandleHash: orders.guestHandleHash,
      ownerId: orders.ownerId,
    })
    .from(orders)
    .innerJoin(payments, eq(payments.orderId, orders.id))
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!record || !record.requestId) throw new Error("Payment was not found");

  if (["approved", "rejected", "refunded", "cancelled"].includes(record.paymentStatus)) {
    return {
      orderId: record.orderId,
      reference: record.reference,
      orderStatus: record.orderStatus,
      paymentStatus: record.paymentStatus,
      message:
        record.paymentStatus === "approved" ? "Payment confirmed" : "Payment closed",
    };
  }

  const session = await queryWebCheckoutSession(record.requestId);
  const sessionStatus = session.status.status.toUpperCase();

  await database.transaction(async (transaction) => {
    const [current] = await transaction
      .select({ status: payments.status })
      .from(payments)
      .where(eq(payments.id, record.paymentId))
      .for("update");
    if (!current || current.status !== "pending") return;

    const itemRows = await transaction
      .select({ variantId: orderItems.variantId, quantity: orderItems.quantity })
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
      await transaction.update(orders).set({ status: "paid", updatedAt: new Date() }).where(eq(orders.id, record.orderId));
      await transaction.update(payments).set({ status: "approved", reason: session.status.reason, providerMessage: session.status.message, updatedAt: new Date() }).where(eq(payments.id, record.paymentId));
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
        const [cart] = await transaction.select({ id: carts.id }).from(carts).where(eq(carts.guestHandleHash, record.guestHandleHash)).limit(1);
        if (cart) await transaction.delete(cartItems).where(eq(cartItems.cartId, cart.id));
      }
    } else if (["REJECTED", "FAILED", "PARTIAL_EXPIRED"].includes(sessionStatus)) {
      for (const item of itemRows) {
        await transaction
          .update(productVariants)
          .set({ stockReserved: sql`${productVariants.stockReserved} - ${item.quantity}`, updatedAt: new Date() })
          .where(eq(productVariants.id, item.variantId));
      }
      await transaction.update(orders).set({ status: sessionStatus === "FAILED" ? "failed" : "cancelled", updatedAt: new Date() }).where(eq(orders.id, record.orderId));
      await transaction.update(payments).set({ status: sessionStatus === "FAILED" ? "failed" : "rejected", reason: session.status.reason, providerMessage: session.status.message, updatedAt: new Date() }).where(eq(payments.id, record.paymentId));
    }

    await transaction.insert(paymentEvents).values({
      paymentId: record.paymentId,
      eventType: "session_queried",
      previousStatus: "pending",
      nextStatus: sessionStatus === "APPROVED" ? "approved" : ["REJECTED", "FAILED", "PARTIAL_EXPIRED"].includes(sessionStatus) ? "rejected" : "pending",
      source: "query",
      payload: {
        sessionStatus,
        reason: session.status.reason,
        message: session.status.message,
      },
    });
  });

  const resolvedStatus = sessionStatus === "APPROVED"
    ? "approved"
    : ["REJECTED", "FAILED", "PARTIAL_EXPIRED"].includes(sessionStatus)
      ? "rejected"
      : "pending";

  return {
    orderId: record.orderId,
    reference: record.reference,
    orderStatus: resolvedStatus === "approved" ? "paid" : resolvedStatus === "rejected" ? "cancelled" : "payment_pending",
    paymentStatus: resolvedStatus,
    message: session.status.message,
  };
}
