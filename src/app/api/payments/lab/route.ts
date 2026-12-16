import { cookies } from "next/headers";
import { openLab, sealLab } from "@/infrastructure/payments/lab-context";
import { NextResponse } from "next/server";

import { getCurrentMember } from "@/features/auth/services/session-service";
import { runPlacetopayOperation } from "@/infrastructure/payments/placetopay-operations";

export async function POST(request: Request) {
  const member = await getCurrentMember();
  if (!member)
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 },
    );
  try {
    const name = "vitrina_lab";
    const context = openLab((await cookies()).get(name)?.value, member.user.id);
    const result = await runPlacetopayOperation(
      await request.json(),
      context,
      new URL(request.url).origin,
    );
    const response = NextResponse.json({ result, tokenReady: !!context.token });
    response.cookies.set(name, sealLab(context, member.user.id), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/api/payments/lab",
      sameSite: "lax",
      maxAge: 3600,
    });
    return response;
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error &&
          ["scope", "token", "OTP"].includes(error.message)
            ? error.message
            : "provider",
      },
      { status: 400 },
    );
  }
}
