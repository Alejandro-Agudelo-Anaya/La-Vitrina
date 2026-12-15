import { NextResponse } from "next/server";

import { getCurrentMember } from "@/features/auth/services/session-service";
import { runPlacetopayOperation } from "@/infrastructure/payments/placetopay-operations";

export async function POST(request: Request) {
  const member = await getCurrentMember();
  if (!member) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  try {
    const result = await runPlacetopayOperation(await request.json());
    return NextResponse.json({ result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Provider operation failed" },
      { status: 400 },
    );
  }
}
