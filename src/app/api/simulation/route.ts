import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentMember } from "@/features/auth/services/session-service";
import {
  advanceSimulationDays,
  getSimulationClock,
  setSimulationSpeed,
  syncSimulationClock,
} from "@/features/orders/services/simulation-service";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("jump"), days: z.number().int().min(1).max(365) }),
  z.object({ action: z.literal("speed"), speed: z.union([z.literal(1), z.literal(2)]) }),
  z.object({ action: z.literal("read") }),
]);

export async function GET() {
  const member = await getCurrentMember();
  if (!member) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ clock: await getSimulationClock(member.user.id) });
}

export async function POST(request: Request) {
  const member = await getCurrentMember();
  if (!member) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const input = actionSchema.parse(await request.json());
    if (input.action === "jump") {
      const result = await advanceSimulationDays(member.user.id, input.days);
      return NextResponse.json({ result });
    }
    if (input.action === "speed") {
      const clock = await setSimulationSpeed(member.user.id, input.speed);
      return NextResponse.json({ clock });
    }
    return NextResponse.json({ clock: await syncSimulationClock(member.user.id) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid simulation action" },
      { status: 400 },
    );
  }
}
