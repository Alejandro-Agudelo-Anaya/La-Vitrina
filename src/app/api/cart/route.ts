import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentMember } from "@/features/auth/services/session-service";
import {
  addGuestCartItem,
  addMemberCartItem,
  createGuestCartHandle,
  getGuestCart,
  getMemberCart,
  guestCookieValue,
  GUEST_COOKIE_NAME,
  updateGuestCartItem,
  updateMemberCartItem,
} from "@/features/cart/services/cart-service";

const addItemSchema = z.object({
  variantSku: z.string().trim().min(1),
  quantity: z.number().int().min(1).max(20).default(1),
});

const updateItemSchema = z.object({
  itemId: z.uuid(),
  quantity: z.number().int().min(0).max(20),
});

async function requireGuestHandle() {
  const handle = await getCartHandle(true);
  if (!handle) throw new Error("Could not establish cart session");
  return handle;
}

async function getCartHandle(create = false) {
  const cookieStore = await cookies();
  const existing = guestCookieValue(cookieStore.get(GUEST_COOKIE_NAME)?.value);
  if (existing) return existing;
  if (!create) return null;

  const handle = createGuestCartHandle();
  cookieStore.set(GUEST_COOKIE_NAME, handle, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return handle;
}

export async function GET() {
  const member = await getCurrentMember();
  if (member)
    return NextResponse.json({ cart: await getMemberCart(member.user.id) });
  const handle = await getCartHandle();
  const cart = handle
    ? await getGuestCart(handle)
    : { currency: "COP", items: [] };
  return NextResponse.json({ cart });
}

export async function POST(request: Request) {
  try {
    const input = addItemSchema.parse(await request.json());
    const member = await getCurrentMember();
    const cart = member
      ? await addMemberCartItem(
          member.user.id,
          input.variantSku,
          input.quantity,
        )
      : await addGuestCartItem(
          await requireGuestHandle(),
          input.variantSku,
          input.quantity,
        );
    return NextResponse.json({ cart });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Invalid cart request",
      },
      { status: 400 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const input = updateItemSchema.parse(await request.json());
    const member = await getCurrentMember();
    if (member) {
      return NextResponse.json({
        cart: await updateMemberCartItem(
          member.user.id,
          input.itemId,
          input.quantity,
        ),
      });
    }
    const handle = await getCartHandle();
    if (!handle) throw new Error("Cart was not found");
    const cart = await updateGuestCartItem(
      handle,
      input.itemId,
      input.quantity,
    );
    return NextResponse.json({ cart });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Invalid cart request",
      },
      { status: 400 },
    );
  }
}
