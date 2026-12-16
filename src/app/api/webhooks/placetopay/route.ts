import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { reconcileGuestOrder } from "@/features/checkout/services/payment-reconciliation-service";
import { reconcileMembershipOrder } from "@/features/membership/services/membership-service";
import { getAdminDatabase } from "@/infrastructure/database/client";
import {
  payments,
  orders,
  webhookEvents,
} from "@/infrastructure/database/schema";
import {
  checkoutNotificationSchema,
  gatewayNotificationSchema,
  verifyCheckoutNotification,
  verifyGatewayNotification,
  getNotificationEventKey,
} from "@/infrastructure/payments/placetopay-notification";

export async function POST(request: Request) {
  const secret = process.env.PLACETOPAY_SECRET_KEY;
  if (!secret) return NextResponse.json({ accepted: false }, { status: 503 });
  const parsed = z
    .union([checkoutNotificationSchema, gatewayNotificationSchema])
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ accepted: false }, { status: 400 });
  const n = parsed.data;
  const checkout = "requestId" in n;
  const valid = checkout
    ? verifyCheckoutNotification(n, secret)
    : verifyGatewayNotification(n, secret);
  if (!valid) return NextResponse.json({ accepted: false }, { status: 401 });
  const eventKey = checkout
    ? getNotificationEventKey(n)
    : createHash("sha256")
        .update("gateway:" + n.signature)
        .digest("hex");
  const { database } = await getAdminDatabase();
  const [payment] = await database
    .select({
      id: payments.id,
      orderId: orders.id,
      ownerId: orders.ownerId,
      flow: payments.flow,
    })
    .from(payments)
    .innerJoin(orders, eq(orders.id, payments.orderId))
    .where(
      and(
        eq(payments.merchantReference, n.reference),
        checkout
          ? eq(payments.requestId, n.requestId)
          : eq(payments.internalReference, n.internalReference),
      ),
    )
    .limit(1);
  if (!payment) return NextResponse.json({ accepted: false }, { status: 202 });
  await database
    .insert(webhookEvents)
    .values({
      eventKey,
      product: checkout ? "webcheckout" : "gateway",
      paymentId: payment.id,
      signatureValid: true,
      payload: n,
      processed: false,
    })
    .onConflictDoNothing();
  const [event] = await database
    .select()
    .from(webhookEvents)
    .where(eq(webhookEvents.eventKey, eventKey));
  if (!event?.processed) {
    if (payment.flow === "membership_subscription" && payment.ownerId) {
      const result = await reconcileMembershipOrder(
        payment.ownerId,
        payment.orderId,
      );
      if (result.status === "pending")
        return NextResponse.json({ accepted: true }, { status: 202 });
    } else {
      const result = await reconcileGuestOrder(payment.orderId);
      if (result.paymentStatus === "pending")
        return NextResponse.json({ accepted: true }, { status: 202 });
    }
    await database
      .update(webhookEvents)
      .set({ processed: true, processedAt: new Date() })
      .where(eq(webhookEvents.eventKey, eventKey));
  }
  return NextResponse.json({ accepted: true });
}
