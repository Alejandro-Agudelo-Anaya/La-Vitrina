import { isIP } from "node:net";
import { ZodError } from "zod";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getCurrentMember } from "@/features/auth/services/session-service";
import {
  guestCookieValue,
  GUEST_COOKIE_NAME,
} from "@/features/cart/services/cart-service";
import {
  startCheckoutSchema,
  startGuestCheckout,
} from "@/features/checkout/services/checkout-service";

export async function POST(request: Request) {
  try {
    const handle = guestCookieValue(
      (await cookies()).get(GUEST_COOKIE_NAME)?.value,
    );
    const body = await request.json();
    const origin = new URL(request.url).origin;
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
    const input = startCheckoutSchema.parse({
      ...body,
      origin,
      ipAddress: isIP(ip) ? ip : "127.0.0.1",
      userAgent: request.headers.get("user-agent")?.slice(0, 255) || "Vitrina",
    });
    const member = await getCurrentMember();
    if (!member && !handle) throw new Error("Cart was not found");
    const result = await startGuestCheckout(
      member ? `owner:${member.user.id}` : handle!,
      input,
      member?.user.id,
    );
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof ZodError
            ? "invalid"
            : error instanceof Error &&
                /stock|Cart changed|Cart is empty|Cart was not found|unavailable/.test(
                  error.message,
                )
              ? "cart"
              : "provider",
      },
      { status: 400 },
    );
  }
}
