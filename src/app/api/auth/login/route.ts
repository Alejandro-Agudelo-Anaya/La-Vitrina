import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  guestCookieValue,
  GUEST_COOKIE_NAME,
  mergeGuestCart,
} from "@/features/cart/services/cart-service";
import { loginSchema } from "@/features/auth/domain/registration";
import {
  InvalidCredentials,
  signInMember,
} from "@/features/auth/services/amplify-auth-service";
import { transferAuthCookies } from "@/features/auth/services/cookie-transfer";

export async function POST(request: Request) {
  try {
    const parsed = loginSchema.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) throw new InvalidCredentials();
    const input = parsed.data;
    const result = await signInMember(input, new URL(request.url).origin);
    const guestHandle = guestCookieValue(
      (await cookies()).get(GUEST_COOKIE_NAME)?.value,
    );
    const cartNotice = guestHandle
      ? await mergeGuestCart(result.user.id, guestHandle)
          .then((adjusted) => (adjusted ? "adjusted" : undefined))
          .catch(() => "deferred")
      : undefined;
    const response = NextResponse.json({ user: result.user, cartNotice });
    transferAuthCookies(response, result.setCookieHeaders);
    return response;
  } catch (error) {
    if (!(error instanceof InvalidCredentials))
      return NextResponse.json({ error: "login_unavailable" }, { status: 503 });
    return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
  }
}
