import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentMember } from "@/features/auth/services/session-service";
import {
  enableAutopay,
  processMembershipTick,
  startMembership,
  stopAutopay,
} from "@/features/membership/services/membership-service";

const terms = {
  amount: z.number().int().positive(),
  currency: z.literal("COP"),
};
const join = { ...terms, locale: z.enum(["es", "en"]) };
const schema = z.discriminatedUnion("kind", [
  z.object({ ...join, kind: z.literal("web"), consent: z.boolean() }),
  z.object({ ...join, kind: z.literal("gateway"), consent: z.literal(true) }),
  z.object({ ...terms, kind: z.literal("enable"), consent: z.literal(true) }),
  z.object({ kind: z.literal("stop") }),
  z.object({
    kind: z.literal("test"),
    period: z.iso.datetime(),
    confirm: z.literal(true),
  }),
  z.object({ kind: z.literal("sync") }),
]);
export async function POST(request: Request) {
  const member = await getCurrentMember();
  if (!member) return NextResponse.json({ error: "auth" }, { status: 401 });
  const origin = new URL(request.url).origin;
  if (
    request.headers.get("origin") !== origin ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return NextResponse.json({ error: "origin" }, { status: 403 });
  const input = schema.safeParse(await request.json().catch(() => null)).data;
  if (!input) return NextResponse.json({ error: "input" }, { status: 400 });
  const owner = member.user.id;
  try {
    if (input.kind === "sync")
      return NextResponse.json(await processMembershipTick(origin, owner));
    if (input.kind === "stop") await stopAutopay(owner);
    else if (input.kind === "enable")
      await enableAutopay(owner, input.amount, input.currency);
    else return NextResponse.json(await startMembership(owner, origin, input));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "review" }, { status: 409 });
  }
}
