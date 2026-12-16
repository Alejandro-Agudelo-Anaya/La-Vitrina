import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  guestCookieValue,
  GUEST_COOKIE_NAME,
  mergeGuestCart,
} from "@/features/cart/services/cart-service";
import { fieldErrors } from "@/features/auth/domain/form-feedback";
import { registrationSchema } from "@/features/auth/domain/registration";
import {
  registerMember,
  UsernameTaken,
} from "@/features/auth/services/amplify-auth-service";
import { transferAuthCookies } from "@/features/auth/services/cookie-transfer";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const validation = registrationSchema.safeParse(body);
    if (!validation.success)
      return NextResponse.json(
        {
          error: "invalid",
          fields: fieldErrors(
            validation.error,
            body?.locale === "en" ? "en" : "es",
          ),
        },
        { status: 400 },
      );
    const input = validation.data;
    const result = await registerMember(input, new URL(request.url).origin);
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
    if (error instanceof UsernameTaken)
      return NextResponse.json({ error: "username_taken" }, { status: 409 });
    return NextResponse.json(
      { error: "registration_unavailable" },
      { status: 503 },
    );
  }
}
