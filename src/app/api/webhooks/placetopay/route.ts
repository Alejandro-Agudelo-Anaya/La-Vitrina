import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { reconcileGuestOrder } from "@/features/checkout/services/payment-reconciliation-service";
import { reconcileMembershipOrder } from "@/features/membership/services/membership-service";
import { getAdminDatabase } from "@/infrastructure/database/client";
import { orders, payments, webhookEvents } from "@/infrastructure/database/schema";
import {
  checkoutNotificationSchema,
  getNotificationEventKey,
  verifyCheckoutNotification,
} from "@/infrastructure/payments/placetopay-notification";

export async function POST(request: Request) {
  try {
    const notification = checkoutNotificationSchema.parse(await request.json());
    const secretKey = process.env.PLACETOPAY_SECRET_KEY;
    if (!secretKey) throw new Error("Placetopay secret is unavailable");
    const valid = verifyCheckoutNotification(notification, secretKey);
    const eventKey = getNotificationEventKey(notification);
    const { database } = await getAdminDatabase();

    const [payment] = await database
      .select({
        id: payments.id,
        orderId: payments.orderId,
        flow: payments.flow,
        ownerId: orders.ownerId,
      })
      .from(payments)
      .innerJoin(orders, eq(payments.orderId, orders.id))
      .where(eq(payments.requestId, notification.requestId))
      .limit(1);

    const [event] = await database
      .insert(webhookEvents)
      .values({
        eventKey,
        product: "webcheckout",
        paymentId: payment?.id,
        signatureValid: valid,
        payload: notification,
        processed: false,
      })
      .onConflictDoNothing()
      .returning({ id: webhookEvents.id });

    if (!valid || !payment) return NextResponse.json({ accepted: false }, { status: 202 });
    if (event) {
      if (payment.flow === "membership_subscription" && payment.ownerId) {
        await reconcileMembershipOrder(payment.ownerId, payment.orderId);
      } else {
        await reconcileGuestOrder(payment.orderId);
      }
      await database
        .update(webhookEvents)
        .set({ processed: true, processedAt: new Date() })
        .where(eq(webhookEvents.eventKey, eventKey));
    }
    return NextResponse.json({ accepted: true });
  } catch {
    return NextResponse.json({ accepted: false }, { status: 202 });
  }
}
