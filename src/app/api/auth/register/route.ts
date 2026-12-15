import { NextResponse } from "next/server";

import { registrationSchema } from "@/features/auth/domain/registration";
import { registerMember } from "@/features/auth/services/amplify-auth-service";
import { transferAuthCookies } from "@/features/auth/services/cookie-transfer";

export async function POST(request: Request) {
  try {
    const input = registrationSchema.parse(await request.json());
    const result = await registerMember(input, new URL(request.url).origin);
    const response = NextResponse.json({ user: result.user });
    transferAuthCookies(response, result.setCookieHeaders);
    return response;
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Registration failed" },
      { status: 400 },
    );
  }
}
