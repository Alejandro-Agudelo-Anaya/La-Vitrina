import { randomUUID } from "node:crypto";

import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { getAdminDatabase } from "@/infrastructure/database/client";
import {
  addresses,
  membershipInvoices,
  membershipPlans,
  memberships,
  orders,
  paymentEvents,
  payments,
  profiles,
} from "@/infrastructure/database/schema";
import {
  createWebCheckoutSession,
  queryWebCheckoutSession,
} from "@/infrastructure/payments/placetopay-client";
import { hasMembershipAccess } from "@/features/membership/domain/entitlement";

const membershipSubscriptionSchema = z
  .object({
    instrument: z
      .array(
        z.object({
          keyword: z.string(),
          value: z.string().nullable(),
          displayOn: z.string().nullable().optional(),
        }),
      )
      .nullable()
      .optional(),
  })
  .nullable()
  .optional();

export async function getMembershipPlan() {
  const { database } = await getAdminDatabase();
  const [plan] = await database
    .select()
    .from(membershipPlans)
    .where(
      and(
        eq(membershipPlans.code, "vitrina_plus"),
        eq(membershipPlans.active, true),
      ),
    )
    .limit(1);
  return plan ?? null;
}

export async function getMemberMembership(ownerId: string) {
  const { database } = await getAdminDatabase();
  const [membership] = await database
    .select()
    .from(memberships)
    .where(eq(memberships.ownerId, ownerId))
    .limit(1);
  return membership ?? null;
}

export async function getMembershipInvoices(ownerId: string) {
  const { database } = await getAdminDatabase();
  return database
    .select()
    .from(membershipInvoices)
    .where(eq(membershipInvoices.ownerId, ownerId))
    .orderBy(membershipInvoices.createdAt);
}

export async function memberHasPremiumAccess(ownerId: string) {
  return hasMembershipAccess(await getMemberMembership(ownerId));
}

export async function startMembership(
  ownerId: string,
  locale: "es" | "en",
  origin: string,
) {
  const { database } = await getAdminDatabase();
  const [profile] = await database
    .select()
    .from(profiles)
    .where(eq(profiles.ownerId, ownerId))
    .limit(1);
  const [address] = await database
    .select()
    .from(addresses)
    .where(and(eq(addresses.ownerId, ownerId), eq(addresses.isDefault, true)))
    .limit(1);
  const plan = await getMembershipPlan();
  if (!profile || !plan)
    throw new Error("Membership profile or plan was not found");
  const current = await getMemberMembership(ownerId);
  if (hasMembershipAccess(current)) return { alreadyActive: true } as const;

  const prepared = await database.transaction(async (transaction) => {
    const reference = `MEM-${randomUUID().replaceAll("-", "").slice(0, 18).toUpperCase()}`;
    const [order] = await transaction
      .insert(orders)
      .values({
        reference,
        ownerId,
        deliveryAddress: address ?? { lineOne: "Membership-only order" },
        status: "payment_pending",
        totalMinor: plan.priceMinor,
        currency: plan.currency,
      })
      .returning({ id: orders.id });
    if (!order) throw new Error("Could not create membership order");

    const [payment] = await transaction
      .insert(payments)
      .values({
        orderId: order.id,
        provider: "placetopay_webcheckout",
        flow: "membership_subscription",
        idempotencyKey: randomUUID(),
        merchantReference: reference,
        status: "pending",
        amountMinor: plan.priceMinor,
        currency: plan.currency,
        redactedResponse: {},
      })
      .returning({ id: payments.id });
    if (!payment) throw new Error("Could not create membership payment");

    await transaction
      .insert(memberships)
      .values({
        ownerId,
        planId: plan.id,
        status: "pending",
      })
      .onConflictDoUpdate({
        target: memberships.ownerId,
        set: { planId: plan.id, status: "pending", updatedAt: new Date() },
      });

    await transaction.insert(paymentEvents).values({
      paymentId: payment.id,
      eventType: "membership_checkout_started",
      previousStatus: "created",
      nextStatus: "pending",
      source: "request",
      payload: { planCode: plan.code },
    });

    return { order, paymentId: payment.id, plan, reference };
  });

  try {
    const session = await createWebCheckoutSession({
      locale: locale === "es" ? "es_CO" : "en_US",
      payment: {
        reference: prepared.reference,
        description:
          locale === "es" ? "Membresía Vitrina+" : "Vitrina+ membership",
        amount: {
          currency: prepared.plan.currency,
          total: prepared.plan.priceMinor,
        },
        subscribe: true,
      },
      expiration: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      ipAddress: "127.0.0.1",
      userAgent: "Vitrina membership checkout",
      returnUrl: `${origin}/${locale}/account/membership/result?order=${prepared.order.id}`,
      cancelUrl: `${origin}/${locale}/account/membership/result?order=${prepared.order.id}`,
      buyer: {
        name: profile.firstName,
        surname: profile.lastName,
        document: profile.documentId,
        mobile: profile.phone,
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
          },
          updatedAt: new Date(),
        })
        .where(eq(payments.id, prepared.paymentId));
    });

    return {
      alreadyActive: false,
      orderId: prepared.order.id,
      processUrl: session.processUrl,
    } as const;
  } catch (error) {
    await database
      .update(orders)
      .set({ status: "failed", updatedAt: new Date() })
      .where(eq(orders.id, prepared.order.id));
    await database
      .update(payments)
      .set({
        status: "failed",
        providerMessage:
          error instanceof Error ? error.message : "Membership payment failed",
      })
      .where(eq(payments.id, prepared.paymentId));
    throw error;
  }
}

export async function reconcileMembershipOrder(
  ownerId: string,
  orderId: string,
) {
  const { database } = await getAdminDatabase();
  const [record] = await database
    .select({
      paymentId: payments.id,
      reference: payments.merchantReference,
      requestId: payments.requestId,
      paymentStatus: payments.status,
      planId: membershipPlans.id,
      amountMinor: payments.amountMinor,
      currency: payments.currency,
    })
    .from(payments)
    .innerJoin(orders, eq(payments.orderId, orders.id))
    .innerJoin(membershipPlans, eq(membershipPlans.code, "vitrina_plus"))
    .where(
      and(
        eq(orders.id, orderId),
        eq(orders.ownerId, ownerId),
        eq(payments.flow, "membership_subscription"),
      ),
    )
    .limit(1);
  if (!record?.requestId) throw new Error("Membership payment was not found");

  if (record.paymentStatus !== "pending")
    return { status: record.paymentStatus };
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
    request.payment.reference !== record.reference ||
    request.payment.amount.currency !== record.currency ||
    request.payment.amount.total !== record.amountMinor
  )
    throw new Error("Payment mismatch");
  const status = session.status.status.toUpperCase();
  if (!["APPROVED", "REJECTED", "FAILED"].includes(status)) {
    return { status: record.paymentStatus };
  }

  await database.transaction(async (transaction) => {
    const [current] = await transaction
      .select()
      .from(payments)
      .where(eq(payments.id, record.paymentId))
      .for("update");
    if (current?.status !== "pending") return;
    if (status === "APPROVED") {
      const subscription = membershipSubscriptionSchema.parse(
        session.subscription,
      );
      const token =
        subscription?.instrument?.find((field) => field.keyword === "token")
          ?.value ?? null;
      const startsAt = new Date();
      const renewsAt = new Date(startsAt);
      renewsAt.setMonth(renewsAt.getMonth() + 1);
      const [membership] = await transaction
        .update(memberships)
        .set({
          planId: record.planId,
          status: "active",
          providerTokenReference: token,
          startsAt,
          renewsAt,
          cancelledAt: null,
          updatedAt: new Date(),
        })
        .where(eq(memberships.ownerId, ownerId))
        .returning({ id: memberships.id });
      if (membership) {
        await transaction.insert(membershipInvoices).values({
          membershipId: membership.id,
          paymentId: record.paymentId,
          ownerId,
          periodStart: startsAt,
          periodEnd: renewsAt,
          amountMinor: record.amountMinor,
          currency: record.currency,
          status: "paid",
          simulated: false,
        });
      }
      await transaction
        .update(orders)
        .set({ status: "paid", updatedAt: new Date() })
        .where(eq(orders.id, orderId));
      await transaction
        .update(payments)
        .set({
          status: "approved",
          reason: session.status.reason,
          providerMessage: session.status.message,
        })
        .where(eq(payments.id, record.paymentId));
    } else {
      await transaction
        .update(memberships)
        .set({ status: "expired", updatedAt: new Date() })
        .where(
          and(
            eq(memberships.ownerId, ownerId),
            eq(memberships.status, "pending"),
          ),
        );
      await transaction
        .update(orders)
        .set({
          status: status === "FAILED" ? "failed" : "cancelled",
          updatedAt: new Date(),
        })
        .where(eq(orders.id, orderId));
      await transaction
        .update(payments)
        .set({
          status: status === "FAILED" ? "failed" : "rejected",
          reason: session.status.reason,
          providerMessage: session.status.message,
        })
        .where(eq(payments.id, record.paymentId));
    }
  });
  return { status: status === "APPROVED" ? "approved" : "rejected" };
}
