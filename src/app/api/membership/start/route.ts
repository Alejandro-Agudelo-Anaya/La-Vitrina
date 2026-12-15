import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentMember } from "@/features/auth/services/session-service";
import { startMembership } from "@/features/membership/services/membership-service";

export async function POST(request: Request) {
  const member = await getCurrentMember();
  if (!member) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  try {
    const input = z.object({ locale: z.enum(["es", "en"]) }).parse(await request.json());
    const result = await startMembership(member.user.id, input.locale, new URL(request.url).origin);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Membership checkout failed" }, { status: 400 });
  }
}
