import { NextResponse } from "next/server";

import { getAdminDatabase } from "@/infrastructure/database/client";
import { simulationClocks } from "@/infrastructure/database/schema";
import { syncSimulationClock } from "@/features/orders/services/simulation-service";
import { isAuthorizedJobRequest } from "@/infrastructure/scheduler/job-auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isAuthorizedJobRequest(request.headers.get("x-vitrina-job-secret"), process.env.VITRINA_JOB_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { database } = await getAdminDatabase();
  const clocks = await database.select({ ownerId: simulationClocks.ownerId }).from(simulationClocks);
  const results = [];
  for (const clock of clocks) {
    results.push(await syncSimulationClock(clock.ownerId));
  }
  return NextResponse.json({ clocks: clocks.length, advanced: results.filter((clock) => clock.simulatedAt.getTime() > 0).length });
}
