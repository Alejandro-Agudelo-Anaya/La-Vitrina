import { processMembershipTick } from "@/features/membership/services/membership-service";
import { and, asc, eq, lt, ne } from "drizzle-orm";
import { reconcileGuestOrder } from "@/features/checkout/services/payment-reconciliation-service";
import { payments } from "@/infrastructure/database/schema";
import { NextResponse } from "next/server";

import { getAdminDatabase } from "@/infrastructure/database/client";
import { simulationClocks } from "@/infrastructure/database/schema";
import { syncSimulationClock } from "@/features/orders/services/simulation-service";
import { isAuthorizedJobRequest } from "@/infrastructure/scheduler/job-auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (
    !isAuthorizedJobRequest(
      request.headers.get("x-vitrina-job-secret"),
      process.env.VITRINA_JOB_SECRET,
    )
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { database } = await getAdminDatabase();
  const billing = await processMembershipTick(new URL(request.url).origin);
  const outstanding = await database
    .select()
    .from(payments)
    .where(
      and(
        eq(payments.status, "pending"),
        ne(payments.flow, "membership_subscription"),
        lt(payments.updatedAt, new Date(Date.now() - 120000)),
      ),
    )
    .orderBy(asc(payments.updatedAt))
    .limit(5);
  await Promise.allSettled(
    outstanding.map(async (payment) => {
      await database
        .update(payments)
        .set({ updatedAt: new Date() })
        .where(eq(payments.id, payment.id));
      await reconcileGuestOrder(payment.orderId);
    }),
  );
  const clocks = await database
    .select({ ownerId: simulationClocks.ownerId })
    .from(simulationClocks);
  const results = [];
  for (const clock of clocks) {
    results.push(await syncSimulationClock(clock.ownerId));
  }
  return NextResponse.json({
    billing,
    clocks: clocks.length,
    advanced: results.filter((clock) => clock.simulatedAt.getTime() > 0).length,
  });
}
