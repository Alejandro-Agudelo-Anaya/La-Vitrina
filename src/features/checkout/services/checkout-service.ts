import { randomUUID } from "node:crypto";

import { eq, sql } from "drizzle-orm";
import { z } from "zod";

import { hashGuestCartHandle } from "@/features/cart/services/cart-service";
import { getAdminDatabase } from "@/infrastructure/database/client";
import {
  cartItems,
  carts,
  orderItems,
  orders,
  paymentEvents,
  payments,
  products,
  productVariants,
} from "@/infrastructure/database/schema";
import { createWebCheckoutSession } from "@/infrastructure/payments/placetopay-client";

export const startCheckoutSchema = z.object({
  idempotencyKey: z.uuid(),
  locale: z.enum(["es", "en"]),
  origin: z.url(),
  customer: z.object({
    firstName: z.string().trim().min(2).max(80),
    lastName: z.string().trim().min(2).max(100),
    documentId: z.string().trim().regex(/^\d{6,12}$/),
    email: z.email().optional(),
    phone: z.string().trim().regex(/^\+?[0-9\s-]{8,18}$/),
  }),
  address: z.object({
    lineOne: z.string().trim().min(5).max(200),
    city: z.string().trim().min(2).max(100),
    stateRegion: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().max(20).optional(),
    country: z.string().length(2).default("CO"),
  }),
});

export type StartCheckoutInput = z.infer<typeof startCheckoutSchema>;

function getMajorAmount(minor: number, currency: string) {
  const digits = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).resolvedOptions().maximumFractionDigits ?? 2;
  return minor / 10 ** digits;
}

export async function startGuestCheckout(
  guestHandle: string,
  input: StartCheckoutInput,
  ownerId?: string,
) {
  const { database } = await getAdminDatabase();
  const handleHash = hashGuestCartHandle(guestHandle);

  const [existingPayment] = await database
    .select({
      requestId: payments.requestId,
      status: payments.status,
      redactedResponse: payments.redactedResponse,
      orderId: payments.orderId,
    })
    .from(payments)
    .where(eq(payments.idempotencyKey, input.idempotencyKey))
    .limit(1);

  if (existingPayment) {
    const processUrl = (existingPayment.redactedResponse as { processUrl?: string })?.processUrl;
    if (processUrl) {
      return {
        orderId: existingPayment.orderId,
        requestId: existingPayment.requestId,
        processUrl,
        replayed: true,
      };
    }
  }

  const prepared = await database.transaction(async (transaction) => {
    const [cart] = await transaction
      .select({ id: carts.id, currency: carts.currency })
      .from(carts)
      .where(eq(carts.guestHandleHash, handleHash))
      .limit(1);
    if (!cart) throw new Error("Cart was not found");

    const lines = await transaction
      .select({
        lineId: cartItems.id,
        variantId: productVariants.id,
        variantSku: productVariants.sku,
        size: productVariants.sizeLabel,
        color: productVariants.colorLabel,
        quantity: cartItems.quantity,
        priceMinor: products.priceMinor,
        productId: products.id,
        productNameEs: products.nameEs,
        productNameEn: products.nameEn,
        stockAvailable: productVariants.stockAvailable,
        stockReserved: productVariants.stockReserved,
        productSlug: products.slug,
      })
      .from(cartItems)
      .innerJoin(productVariants, eq(cartItems.variantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(cartItems.cartId, cart.id))
      .for("update");

    if (lines.length === 0) throw new Error("Cart is empty");
    for (const line of lines) {
      if (line.quantity > line.stockAvailable - line.stockReserved) {
        throw new Error(`Insufficient stock for ${line.variantSku}`);
      }
    }

    const totalMinor = lines.reduce(
      (total, line) => total + line.quantity * line.priceMinor,
      0,
    );
    const reference = `VIT-${randomUUID().replaceAll("-", "").slice(0, 18).toUpperCase()}`;

    const [order] = await transaction
      .insert(orders)
      .values({
        reference,
        ownerId,
        guestHandleHash: handleHash,
        deliveryAddress: { ...input.address, ...input.customer },
        status: "payment_pending",
        totalMinor,
        currency: cart.currency,
      })
      .returning({ id: orders.id });
    if (!order) throw new Error("Could not create order");

    await transaction.insert(orderItems).values(
      lines.map((line) => ({
        orderId: order.id,
        variantId: line.variantId,
        productNameSnapshot:
          input.locale === "es" ? line.productNameEs : line.productNameEn,
        variantSnapshot: {
          sku: line.variantSku,
          size: line.size,
          color: line.color,
          productId: line.productId,
          slug: line.productSlug,
        },
        quantity: line.quantity,
        unitPriceMinor: line.priceMinor,
      })),
    );

    const [payment] = await transaction
      .insert(payments)
      .values({
        orderId: order.id,
        provider: "placetopay_webcheckout",
        flow: "standard_payment",
        idempotencyKey: input.idempotencyKey,
        merchantReference: reference,
        status: "pending",
        amountMinor: totalMinor,
        currency: cart.currency,
        redactedResponse: {},
      })
      .returning({ id: payments.id });
    if (!payment) throw new Error("Could not create payment");

    for (const line of lines) {
      await transaction
        .update(productVariants)
        .set({ stockReserved: sql`${productVariants.stockReserved} + ${line.quantity}`, updatedAt: new Date() })
        .where(eq(productVariants.id, line.variantId));
    }

    await transaction.insert(paymentEvents).values({
      paymentId: payment.id,
      eventType: "checkout_started",
      previousStatus: "created",
      nextStatus: "pending",
      source: "request",
      payload: { orderReference: reference, itemCount: lines.length },
    });

    return {
      orderId: order.id,
      paymentId: payment.id,
      reference,
      currency: cart.currency,
      totalMinor,
      lines,
    };
  });

  try {
    const session = await createWebCheckoutSession({
      locale: input.locale === "es" ? "es_CO" : "en_US",
      payment: {
        reference: prepared.reference,
        description: `Vitrina order ${prepared.reference}`,
        amount: {
          currency: prepared.currency,
          total: getMajorAmount(prepared.totalMinor, prepared.currency),
        },
      },
      expiration: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      ipAddress: "127.0.0.1",
      userAgent: "Vitrina server checkout",
      returnUrl: `${input.origin}/${input.locale}/checkout/result?order=${prepared.orderId}`,
      cancelUrl: `${input.origin}/${input.locale}/cart`,
      buyer: {
        name: input.customer.firstName,
        surname: input.customer.lastName,
        document: input.customer.documentId,
        email: input.customer.email,
        mobile: input.customer.phone,
      },
    });

    await database.transaction(async (transaction) => {
      await transaction
        .update(payments)
        .set({
          requestId: session.requestId,
          reason: session.status.reason,
          providerMessage: session.status.message,
          redactedResponse: {
            requestId: session.requestId,
            processUrl: session.processUrl,
            status: session.status.status,
          },
          updatedAt: new Date(),
        })
        .where(eq(payments.id, prepared.paymentId));
      await transaction.insert(paymentEvents).values({
        paymentId: prepared.paymentId,
        eventType: "session_created",
        previousStatus: "pending",
        nextStatus: "pending",
        source: "request",
        payload: { requestId: session.requestId },
      });
    });

    return {
      orderId: prepared.orderId,
      requestId: session.requestId,
      processUrl: session.processUrl,
      replayed: false,
    };
  } catch (error) {
    await database.transaction(async (transaction) => {
      for (const line of prepared.lines) {
        await transaction
          .update(productVariants)
          .set({ stockReserved: sql`${productVariants.stockReserved} - ${line.quantity}`, updatedAt: new Date() })
          .where(eq(productVariants.id, line.variantId));
      }
      await transaction.update(orders).set({ status: "failed", updatedAt: new Date() }).where(eq(orders.id, prepared.orderId));
      await transaction.update(payments).set({ status: "failed", providerMessage: error instanceof Error ? error.message : "Checkout failed", updatedAt: new Date() }).where(eq(payments.id, prepared.paymentId));
    });
    throw error;
  }
}
