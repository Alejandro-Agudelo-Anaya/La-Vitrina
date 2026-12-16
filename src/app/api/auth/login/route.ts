import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  guestCookieValue,
  GUEST_COOKIE_NAME,
  mergeGuestCart,
} from "@/features/cart/services/cart-service";
import { loginSchema } from "@/features/auth/domain/registration";
import { signInMember } from "@/features/auth/services/amplify-auth-service";
import { transferAuthCookies } from "@/features/auth/services/cookie-transfer";

export async function POST(request: Request) {
  try {
    const input = loginSchema.parse(await request.json());
    const result = await signInMember(input, new URL(request.url).origin);
    const guestHandle = guestCookieValue(
      (await cookies()).get(GUEST_COOKIE_NAME)?.value,
    );
    if (guestHandle) await mergeGuestCart(result.user.id, guestHandle);
    const response = NextResponse.json({ user: result.user });
    transferAuthCookies(response, result.setCookieHeaders);
    return response;
  } catch {
    return NextResponse.json(
      { error: "Invalid username or password" },
      { status: 401 },
    );
  }
}
