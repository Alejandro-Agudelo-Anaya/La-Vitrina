import { memberHasPremiumAccess } from "@/features/membership/services/membership-service";
import { randomBytes, createHash } from "node:crypto";

import { and, eq, sql } from "drizzle-orm";

import type { Cart, CartItem } from "@/features/cart/domain/cart";
import { cartSchema } from "@/features/cart/domain/cart";
import { getAdminDatabase } from "@/infrastructure/database/client";
import {
  cartItems,
  carts,
  productMedia,
  products,
  productVariants,
} from "@/infrastructure/database/schema";

const GUEST_COOKIE_NAME = "vitrina_guest_cart";

export { GUEST_COOKIE_NAME };

export function createGuestCartHandle(): string {
  return randomBytes(24).toString("base64url");
}

// Only the server may construct authenticated cart handles.
export function guestCookieValue(value?: string) {
  return value && /^[A-Za-z0-9_-]{32}$/.test(value) ? value : undefined;
}

export function hashGuestCartHandle(handle: string): string {
  return createHash("sha256").update(handle).digest("hex");
}

async function getOrCreateCartId(handle: string): Promise<string> {
  const { database } = await getAdminDatabase();
  const handleHash = hashGuestCartHandle(handle);
  const [existing] = await database
    .select({ id: carts.id })
    .from(carts)
    .where(eq(carts.guestHandleHash, handleHash))
    .limit(1);

  if (existing) return existing.id;

  const [created] = await database
    .insert(carts)
    .values({ guestHandleHash: handleHash, currency: "COP" })
    .returning({ id: carts.id });

  if (!created) throw new Error("Could not create cart");
  return created.id;
}

export async function getGuestCart(
  handle: string,
  premium = false,
): Promise<Cart> {
  const { database } = await getAdminDatabase();
  const handleHash = hashGuestCartHandle(handle);
  const [cart] = await database
    .select({ id: carts.id, currency: carts.currency })
    .from(carts)
    .where(eq(carts.guestHandleHash, handleHash))
    .limit(1);

  if (!cart) return cartSchema.parse({ currency: "COP", items: [] });

  const rows = await database
    .select({
      id: cartItems.id,
      productId: products.id,
      variantId: productVariants.sku,
      slug: products.slug,
      name: products.nameEs,
      image: productMedia.sourcePath,
      size: productVariants.sizeLabel,
      color: productVariants.colorLabel,
      quantity: cartItems.quantity,
      unitPriceMinor: premium
        ? sql<number>`coalesce(${products.memberPriceMinor}, ${products.priceMinor})`.mapWith(
            Number,
          )
        : products.priceMinor,
      available: productVariants.stockAvailable,
      reserved: productVariants.stockReserved,
    })
    .from(cartItems)
    .innerJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .innerJoin(products, eq(productVariants.productId, products.id))
    .leftJoin(
      productMedia,
      and(
        eq(productMedia.productId, products.id),
        eq(productMedia.sortOrder, 0),
      ),
    )
    .where(eq(cartItems.cartId, cart.id));

  const items: CartItem[] = rows.map((row) => ({
    id: row.id,
    productId: row.productId,
    variantId: row.variantId,
    slug: row.slug,
    name: row.name,
    image: row.image ?? "/brand/vitrina-mark.png",
    size: row.size,
    color: row.color,
    quantity: row.quantity,
    unitPriceMinor: row.unitPriceMinor,
    stock: Math.max(0, row.available - row.reserved),
  }));

  return cartSchema.parse({ id: cart.id, currency: cart.currency, items });
}

export async function addGuestCartItem(
  handle: string,
  variantSku: string,
  quantity: number,
  premium = false,
): Promise<Cart> {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 20) {
    throw new RangeError("Quantity must be between 1 and 20");
  }

  const cartId = await getOrCreateCartId(handle);
  const { database } = await getAdminDatabase();

  await database.transaction(async (transaction) => {
    const [variant] = await transaction
      .select({
        id: productVariants.id,
        premiumOnly: products.premiumOnly,
        published: products.published,
        stockAvailable: productVariants.stockAvailable,
        stockReserved: productVariants.stockReserved,
        priceMinor: products.priceMinor,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(productVariants.sku, variantSku))
      .limit(1)
      .for("update", { of: productVariants });

    if (!variant?.published || (variant.premiumOnly && !premium))
      throw new Error("Product unavailable");
    const available = variant.stockAvailable - variant.stockReserved;

    const [currentLine] = await transaction
      .select({ quantity: cartItems.quantity })
      .from(cartItems)
      .where(
        and(eq(cartItems.cartId, cartId), eq(cartItems.variantId, variant.id)),
      )
      .limit(1);

    if ((currentLine?.quantity ?? 0) + quantity > Math.min(20, available)) {
      throw new RangeError("Insufficient stock");
    }

    await transaction
      .insert(cartItems)
      .values({
        cartId,
        variantId: variant.id,
        quantity,
        unitPriceMinor: variant.priceMinor,
      })
      .onConflictDoUpdate({
        target: [cartItems.cartId, cartItems.variantId],
        set: {
          quantity: (currentLine?.quantity ?? 0) + quantity,
          unitPriceMinor: variant.priceMinor,
          updatedAt: new Date(),
        },
      });
  });

  return getGuestCart(handle);
}

export async function getMemberCart(ownerId: string): Promise<Cart> {
  return getGuestCart(
    `owner:${ownerId}`,
    await memberHasPremiumAccess(ownerId),
  );
}

export async function addMemberCartItem(
  ownerId: string,
  variantSku: string,
  quantity: number,
) {
  const handle = `owner:${ownerId}`;
  const { database } = await getAdminDatabase();
  const handleHash = hashGuestCartHandle(handle);
  const [existing] = await database
    .select({ id: carts.id })
    .from(carts)
    .where(eq(carts.guestHandleHash, handleHash))
    .limit(1);
  if (!existing) {
    await database
      .insert(carts)
      .values({ ownerId, guestHandleHash: handleHash, currency: "COP" })
      .onConflictDoNothing();
  }
  await addGuestCartItem(
    handle,
    variantSku,
    quantity,
    await memberHasPremiumAccess(ownerId),
  );
  return getMemberCart(ownerId);
}

export async function updateMemberCartItem(
  ownerId: string,
  itemId: string,
  quantity: number,
) {
  await updateGuestCartItem(`owner:${ownerId}`, itemId, quantity);
  return getMemberCart(ownerId);
}

export async function mergeGuestCart(ownerId: string, guestHandle: string) {
  const { database } = await getAdminDatabase();
  const ownerHandle = `owner:${ownerId}`;
  const ownerHash = hashGuestCartHandle(ownerHandle);
  const guestHash = hashGuestCartHandle(guestHandle);

  return database.transaction(async (transaction) => {
    let adjusted = false;
    const [ownerCart] = await transaction
      .insert(carts)
      .values({ ownerId, guestHandleHash: ownerHash, currency: "COP" })
      .onConflictDoUpdate({ target: carts.guestHandleHash, set: { ownerId } })
      .returning({ id: carts.id });
    const [guestCart] = await transaction
      .select({ id: carts.id })
      .from(carts)
      .where(eq(carts.guestHandleHash, guestHash))
      .limit(1);
    if (!ownerCart || !guestCart || ownerCart.id === guestCart.id) return false;

    const lines = await transaction
      .select()
      .from(cartItems)
      .where(eq(cartItems.cartId, guestCart.id));
    for (const line of lines) {
      const [inventory] = await transaction
        .select({
          available: productVariants.stockAvailable,
          reserved: productVariants.stockReserved,
        })
        .from(productVariants)
        .where(eq(productVariants.id, line.variantId))
        .limit(1)
        .for("update");
      const [existingLine] = await transaction
        .select({ quantity: cartItems.quantity })
        .from(cartItems)
        .where(
          and(
            eq(cartItems.cartId, ownerCart.id),
            eq(cartItems.variantId, line.variantId),
          ),
        )
        .limit(1);
      // Stock can change between browsing as a guest and signing in.
      const desired = (existingLine?.quantity ?? 0) + line.quantity;
      const available = inventory
        ? Math.max(0, inventory.available - inventory.reserved)
        : 0;
      const quantity = Math.min(desired, 20, available);
      if (quantity < desired) adjusted = true;
      if (!quantity) continue;

      await transaction
        .insert(cartItems)
        .values({
          cartId: ownerCart.id,
          variantId: line.variantId,
          quantity,
          unitPriceMinor: line.unitPriceMinor,
        })
        .onConflictDoUpdate({
          target: [cartItems.cartId, cartItems.variantId],
          set: {
            quantity,
            unitPriceMinor: line.unitPriceMinor,
            updatedAt: new Date(),
          },
        });
    }
    await transaction.delete(carts).where(eq(carts.id, guestCart.id));
    return adjusted;
  });
}

export async function updateGuestCartItem(
  handle: string,
  itemId: string,
  quantity: number,
): Promise<Cart> {
  const cartId = await getOrCreateCartId(handle);
  const { database } = await getAdminDatabase();

  if (quantity === 0) {
    await database
      .delete(cartItems)
      .where(and(eq(cartItems.cartId, cartId), eq(cartItems.id, itemId)));
    return getGuestCart(handle);
  }

  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 20) {
    throw new RangeError("Quantity must be between 1 and 20");
  }

  await database.transaction(async (transaction) => {
    const [line] = await transaction
      .select({
        available: productVariants.stockAvailable,
        reserved: productVariants.stockReserved,
        priceMinor: products.priceMinor,
      })
      .from(cartItems)
      .innerJoin(productVariants, eq(cartItems.variantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(and(eq(cartItems.cartId, cartId), eq(cartItems.id, itemId)))
      .limit(1);

    if (!line) throw new Error("Cart item was not found");
    if (quantity > line.available - line.reserved) {
      throw new RangeError("Insufficient stock");
    }

    await transaction
      .update(cartItems)
      .set({ quantity, unitPriceMinor: line.priceMinor, updatedAt: new Date() })
      .where(and(eq(cartItems.cartId, cartId), eq(cartItems.id, itemId)));
  });

  return getGuestCart(handle);
}
