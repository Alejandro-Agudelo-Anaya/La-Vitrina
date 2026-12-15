import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { GUEST_COOKIE_NAME } from "@/features/cart/services/cart-service";
import { startCheckoutSchema, startGuestCheckout } from "@/features/checkout/services/checkout-service";

export async function POST(request: Request) {
  try {
    const handle = (await cookies()).get(GUEST_COOKIE_NAME)?.value;
    if (!handle) throw new Error("Cart was not found");
    const body = await request.json();
    const origin = new URL(request.url).origin;
    const input = startCheckoutSchema.parse({ ...body, origin });
    const result = await startGuestCheckout(handle, input);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Checkout could not start" },
      { status: 400 },
    );
  }
}
