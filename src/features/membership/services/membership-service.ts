import { randomUUID } from "node:crypto";

import { and, eq, desc, isNotNull, isNull, lte, asc } from "drizzle-orm";
import { z } from "zod";

import { getAdminDatabase } from "@/infrastructure/database/client";
import {
  membershipBilling as billing,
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

import { canRenew, nextPeriod } from "../domain/billing";
import {
  chargeToken,
  openToken,
  sealToken,
  tokenizeDemo,
} from "@/infrastructure/payments/membership-token";
import {
  queryGatewayOrder,
  requireSandbox,
} from "@/infrastructure/payments/gateway-order";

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
    .orderBy(desc(membershipInvoices.createdAt));
}

export async function memberHasPremiumAccess(ownerId: string) {
  return hasMembershipAccess(await getMemberMembership(ownerId));
}

export async function billingState(ownerId: string) {
  const { database } = await getAdminDatabase();
  const [row] = await database
    .select({
      consent: billing.consentAt,
      hasToken: isNotNull(billing.sealedToken),
      order: payments.orderId,
      session: payments.redactedResponse,
      amount: billing.authorizedAmount,
      currency: billing.currency,
    })
    .from(billing)
    .leftJoin(payments, eq(billing.pendingPaymentId, payments.id))
    .where(eq(billing.ownerId, ownerId));
  const url = z.object({ processUrl: z.url() }).safeParse(row?.session)
    .data?.processUrl;
  return {
    auto: Boolean(row?.consent && (row.hasToken || row.order)),
    amount: row?.amount,
    currency: row?.currency,
    pending: row?.order,
    processUrl: url,
  };
}

type Attempt =
  | {
      kind: "web" | "gateway";
      consent: boolean;
      amount: number;
      currency: string;
      locale: "es" | "en";
    }
  | { kind: "due" | "test"; period: string };

export async function startMembership(
  ownerId: string,
  origin: string,
  input: Attempt,
) {
  requireSandbox();
  if (
    (
      process.env.PLACETOPAY_CHECKOUT_BASE_URL ??
      "https://checkout-test.placetopay.com"
    ).replace(/\/$/, "") !== "https://checkout-test.placetopay.com"
  )
    throw new Error("Sandbox only");
  const { database } = await getAdminDatabase();
  const plan = await getMembershipPlan();
  if (!plan || plan.intervalMonths !== 1) throw new Error("Plan unavailable");

  // One outstanding intent per owner, including across concurrent browser tabs and job ticks.
  const prepared = await database.transaction(async (tx) => {
    if ("consent" in input) {
      if (
        input.amount !== plan.priceMinor ||
        input.currency !== plan.currency ||
        (!input.consent && input.kind === "gateway")
      )
        throw new Error("Consent mismatch");
      await tx
        .insert(memberships)
        .values({ ownerId, planId: plan.id, status: "pending" })
        .onConflictDoNothing();
    }
    const [member] = await tx
      .select()
      .from(memberships)
      .where(eq(memberships.ownerId, ownerId))
      .for("update");
    if (!member) throw new Error("Unknown account");
    const [mandate] = await tx
      .select()
      .from(billing)
      .where(eq(billing.ownerId, ownerId));
    if (mandate?.pendingPaymentId) throw new Error("Payment in progress");
    const active = hasMembershipAccess(member);
    if ("period" in input) {
      if (
        member.status !== "active" ||
        member.renewsAt?.toISOString() !== input.period ||
        !mandate ||
        !canRenew(plan, mandate) ||
        (input.kind === "due" && active)
      )
        throw new Error("Renewal unavailable");
    } else {
      if (active || mandate?.sealedToken)
        throw new Error("Plan already active");
      await tx
        .update(memberships)
        .set({
          planId: plan.id,
          status: "pending",
          providerTokenReference: null,
          cancelledAt: null,
          updatedAt: new Date(),
        })
        .where(eq(memberships.ownerId, ownerId));
    }
    const reference =
      "MEM-" + randomUUID().replaceAll("-", "").slice(0, 18).toUpperCase();
    const [order] = await tx
      .insert(orders)
      .values({
        ownerId,
        reference,
        deliveryAddress: { lineOne: "Vitrina+" },
        status: "payment_pending",
        totalMinor: plan.priceMinor,
        currency: plan.currency,
      })
      .returning({ id: orders.id });
    if (!order) throw new Error("Order unavailable");
    const [payment] = await tx
      .insert(payments)
      .values({
        orderId: order.id,
        provider:
          input.kind === "web"
            ? "placetopay_webcheckout"
            : "placetopay_gateway",
        flow: "membership_subscription",
        idempotencyKey:
          "period" in input
            ? [
                "membership",
                member.id,
                mandate!.consentAt!.toISOString(),
                input.period,
              ].join(":")
            : randomUUID(),
        merchantReference: reference,
        status: "pending",
        amountMinor: plan.priceMinor,
        currency: plan.currency,
        redactedResponse: {},
      })
      .returning({ id: payments.id });
    if (!payment) throw new Error("Payment unavailable");
    const consentAt =
      "consent" in input
        ? input.consent
          ? new Date()
          : null
        : mandate!.consentAt;
    const state = {
      pendingPaymentId: payment.id,
      authorizedAmount: plan.priceMinor,
      currency: plan.currency,
      consentAt,
      updatedAt: new Date(),
    };
    await tx
      .insert(billing)
      .values({ ownerId, ...state })
      .onConflictDoUpdate({ target: billing.ownerId, set: state });
    await tx.insert(paymentEvents).values({
      paymentId: payment.id,
      eventType: "membership_" + input.kind,
      previousStatus: "created",
      nextStatus: "pending",
      source: "request",
      payload: {
        consentAt,
        amount: plan.priceMinor,
        currency: plan.currency,
        intervalMonths: 1,
      },
    });
    return {
      paymentId: payment.id,
      orderId: order.id,
      reference,
      sealedToken: mandate?.sealedToken,
    };
  });
  const { paymentId, orderId, reference } = prepared;
  const payment = {
    reference,
    description: "Vitrina+",
    amount: { currency: plan.currency, total: plan.priceMinor },
  };
  let submitted = false;
  try {
    if (input.kind === "web") {
      const [profile] = await database
        .select()
        .from(profiles)
        .where(eq(profiles.ownerId, ownerId));
      if (!profile) throw new Error("Missing profile");
      const resultUrl =
        origin +
        "/" +
        input.locale +
        "/account/membership/result?order=" +
        orderId;
      const session = await createWebCheckoutSession({
        locale: input.locale === "es" ? "es_CO" : "en_US",
        payment: { ...payment, subscribe: input.consent || undefined },
        expiration: new Date(Date.now() + 1800000).toISOString(),
        ipAddress: "127.0.0.1",
        userAgent: "Vitrina membership checkout",
        returnUrl: resultUrl,
        cancelUrl: resultUrl,
        buyer: {
          name: profile.firstName,
          surname: profile.lastName,
          document: profile.documentId,
          mobile: profile.phone,
        },
      });
      await database
        .update(payments)
        .set({
          requestId: session.requestId,
          redactedResponse: { processUrl: session.processUrl },
          updatedAt: new Date(),
        })
        .where(eq(payments.id, paymentId));
      return { orderId, processUrl: session.processUrl };
    }
    const token = prepared.sealedToken
      ? openToken(ownerId, prepared.sealedToken)
      : await tokenizeDemo(payment);
    if (!prepared.sealedToken) {
      const saved = await database
        .update(billing)
        .set({ sealedToken: sealToken(ownerId, token) })
        .where(
          and(
            eq(billing.pendingPaymentId, paymentId),
            isNotNull(billing.consentAt),
          ),
        )
        .returning({ id: billing.ownerId });
      if (!saved.length) throw new Error("Consent withdrawn");
    }
    submitted = true;
    const result = await chargeToken(payment, token, origin);
    await finish(
      ownerId,
      paymentId,
      result.status.status,
      result.status.reason,
      result.internalReference,
    );
    return { orderId };
  } catch {
    // A lost process response may hide approval. Only query/search that reference.
    if (!submitted) await finish(ownerId, paymentId, "FAILED", "setup");
    return { orderId };
  }
}

async function finish(
  ownerId: string,
  paymentId: string,
  status: string,
  reason: string,
  internalReference?: number,
  hostedToken?: string | null,
) {
  const { database } = await getAdminDatabase();
  return database.transaction(async (tx) => {
    const [member] = await tx
      .select()
      .from(memberships)
      .where(eq(memberships.ownerId, ownerId))
      .for("update");
    const [payment] = await tx
      .select()
      .from(payments)
      .where(eq(payments.id, paymentId))
      .for("update");
    if (!member || !payment) throw new Error("Payment unavailable");
    if (payment.status !== "pending") return { status: payment.status };
    const [mandate] = await tx
      .select()
      .from(billing)
      .where(eq(billing.ownerId, ownerId));
    if (mandate && mandate.pendingPaymentId !== payment.id)
      throw new Error("Attempt changed");
    const final =
      status === "APPROVED"
        ? "approved"
        : status === "REJECTED"
          ? "rejected"
          : status === "FAILED"
            ? "failed"
            : "pending";
    const now = new Date();
    await tx
      .update(payments)
      .set({ status: final, internalReference, reason, updatedAt: now })
      .where(eq(payments.id, payment.id));
    if (final === "pending") return { status: final };
    const paid = final === "approved";
    const renewal = member.status === "active" && member.renewsAt;
    const start = renewal && renewal > now ? renewal : now;
    const end = nextPeriod(
      start,
      renewal && member.startsAt ? member.startsAt : start,
    );
    if (paid) {
      await tx.insert(membershipInvoices).values({
        membershipId: member.id,
        paymentId,
        ownerId,
        periodStart: start,
        periodEnd: end,
        amountMinor: payment.amountMinor,
        currency: payment.currency,
        status: "paid",
        simulated: false,
      });
    }
    const token =
      paid && mandate?.consentAt
        ? hostedToken
          ? sealToken(ownerId, hostedToken)
          : mandate.sealedToken
        : null;
    await tx
      .update(billing)
      .set({
        pendingPaymentId: null,
        sealedToken: token,
        consentAt: token ? mandate?.consentAt : null,
        updatedAt: now,
      })
      .where(eq(billing.ownerId, ownerId));
    await tx
      .update(memberships)
      .set({
        status:
          paid || hasMembershipAccess(member, now)
            ? "active"
            : renewal
              ? "past_due"
              : "expired",
        startsAt: paid && !renewal ? start : undefined,
        renewsAt: paid ? end : undefined,
        providerTokenReference: null,
        updatedAt: now,
      })
      .where(eq(memberships.ownerId, ownerId));
    await tx
      .update(orders)
      .set({
        status: paid ? "paid" : final === "failed" ? "failed" : "cancelled",
        updatedAt: now,
      })
      .where(eq(orders.id, payment.orderId));
    await tx.insert(paymentEvents).values({
      paymentId,
      eventType: "membership_" + final,
      previousStatus: "pending",
      nextStatus: final,
      source: "query",
      payload: { autoRenew: Boolean(token) },
    });
    return { status: final };
  });
}

export async function reconcileMembershipOrder(
  ownerId: string,
  orderId: string,
) {
  const { database } = await getAdminDatabase();
  const [record] = await database
    .select({ payment: payments })
    .from(payments)
    .innerJoin(orders, eq(payments.orderId, orders.id))
    .where(
      and(
        eq(orders.id, orderId),
        eq(orders.ownerId, ownerId),
        eq(payments.flow, "membership_subscription"),
      ),
    );
  if (!record) throw new Error("Unknown payment");
  const p = record.payment;
  if (p.status !== "pending") return { status: p.status };
  const expected = {
    reference: p.merchantReference,
    amount: { total: p.amountMinor, currency: p.currency },
  };
  if (p.provider === "placetopay_gateway") {
    const result = await queryGatewayOrder(expected, p.internalReference);
    return finish(
      ownerId,
      p.id,
      result.status.status,
      result.status.reason,
      result.internalReference,
    );
  }
  if (!p.requestId) return { status: "pending" };
  const session = await queryWebCheckoutSession(p.requestId);
  const request = z
    .object({
      payment: z.object({
        reference: z.string(),
        amount: z.object({ currency: z.string(), total: z.number() }),
      }),
    })
    .parse(session.request);
  if (
    session.requestId !== p.requestId ||
    request.payment.reference !== expected.reference ||
    request.payment.amount.currency !== p.currency ||
    request.payment.amount.total !== p.amountMinor
  )
    throw new Error("Payment mismatch");
  const token = membershipSubscriptionSchema
    .safeParse(session.subscription)
    .data?.instrument?.find((f) => f.keyword === "token")?.value;
  return finish(
    ownerId,
    p.id,
    session.status.status,
    session.status.reason,
    undefined,
    token,
  );
}

export async function stopAutopay(ownerId: string) {
  const { database } = await getAdminDatabase();
  await database.transaction(async (tx) => {
    await tx
      .update(memberships)
      .set({
        cancelledAt: new Date(),
        providerTokenReference: null,
        updatedAt: new Date(),
      })
      .where(eq(memberships.ownerId, ownerId));
    await tx
      .update(billing)
      .set({ consentAt: null, sealedToken: null, updatedAt: new Date() })
      .where(eq(billing.ownerId, ownerId));
  });
}

export async function processMembershipTick(origin: string, ownerId?: string) {
  const { database } = await getAdminDatabase();
  const rows = await database
    .select({ owner: memberships.ownerId, date: memberships.renewsAt })
    .from(memberships)
    .innerJoin(billing, eq(billing.ownerId, memberships.ownerId))
    .innerJoin(membershipPlans, eq(memberships.planId, membershipPlans.id))
    .where(
      and(
        ownerId ? eq(memberships.ownerId, ownerId) : undefined,
        eq(memberships.status, "active"),
        eq(membershipPlans.active, true),
        eq(membershipPlans.priceMinor, billing.authorizedAmount),
        eq(membershipPlans.currency, billing.currency),
        isNotNull(billing.sealedToken),
        isNotNull(billing.consentAt),
        isNull(billing.pendingPaymentId),
        lte(memberships.renewsAt, new Date()),
      ),
    )
    .orderBy(asc(memberships.renewsAt))
    .limit(5);
  const pending = await database
    .select({ owner: billing.ownerId, order: payments.orderId })
    .from(billing)
    .innerJoin(payments, eq(payments.id, billing.pendingPaymentId))
    .where(
      and(
        ownerId ? eq(billing.ownerId, ownerId) : undefined,
        lte(payments.updatedAt, new Date(Date.now() - 120000)),
      ),
    )
    .orderBy(asc(payments.updatedAt))
    .limit(5);
  const outcomes = await Promise.allSettled([
    ...pending.map((row) => reconcileMembershipOrder(row.owner, row.order)),
    ...rows.map((row) =>
      startMembership(row.owner, origin, {
        kind: "due",
        period: row.date!.toISOString(),
      }),
    ),
  ]);
  return {
    attempts: outcomes.length,
    errors: outcomes.filter((o) => o.status === "rejected").length,
  };
}

// A fresh authorization only saves the sandbox method. The paid period is unchanged.
export async function enableAutopay(
  ownerId: string,
  amount: number,
  currency: string,
) {
  const { database } = await getAdminDatabase();
  const plan = await getMembershipPlan();
  const current = await getMemberMembership(ownerId);
  if (
    !plan ||
    plan.priceMinor !== amount ||
    plan.currency !== currency ||
    plan.intervalMonths !== 1 ||
    !current ||
    !hasMembershipAccess(current)
  )
    throw new Error("Review plan");
  const token = await tokenizeDemo({
    reference: "MEM-" + randomUUID().slice(0, 16),
    description: "Vitrina+",
    amount: { total: amount, currency },
  });
  await database.transaction(async (tx) => {
    const [member] = await tx
      .select()
      .from(memberships)
      .where(eq(memberships.ownerId, ownerId))
      .for("update");
    const [mandate] = await tx
      .select()
      .from(billing)
      .where(eq(billing.ownerId, ownerId));
    if (
      !member ||
      member.updatedAt.getTime() !== current.updatedAt.getTime() ||
      !hasMembershipAccess(member) ||
      mandate?.pendingPaymentId ||
      mandate?.sealedToken
    )
      throw new Error("Plan changed");
    const state = {
      sealedToken: sealToken(ownerId, token),
      consentAt: new Date(),
      authorizedAmount: amount,
      currency,
      updatedAt: new Date(),
    };
    await tx
      .insert(billing)
      .values({ ownerId, ...state })
      .onConflictDoUpdate({ target: billing.ownerId, set: state });
    await tx
      .update(memberships)
      .set({
        providerTokenReference: null,
        cancelledAt: null,
        updatedAt: new Date(),
      })
      .where(eq(memberships.ownerId, ownerId));
  });
}
