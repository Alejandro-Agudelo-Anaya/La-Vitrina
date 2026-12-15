import { z } from "zod";

export const cartItemSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  variantId: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  image: z.string().min(1),
  size: z.string().min(1),
  color: z.string().min(1),
  quantity: z.number().int().positive().max(20),
  unitPriceMinor: z.number().int().positive(),
  stock: z.number().int().nonnegative(),
});

export const cartSchema = z.object({
  id: z.string().min(1).optional(),
  currency: z.string().length(3),
  items: z.array(cartItemSchema),
});

export type Cart = z.infer<typeof cartSchema>;
export type CartItem = z.infer<typeof cartItemSchema>;

export function getCartItemCount(cart: Cart): number {
  return cart.items.reduce((total, item) => total + item.quantity, 0);
}

export function getCartTotal(cart: Cart): number {
  return cart.items.reduce(
    (total, item) => total + item.quantity * item.unitPriceMinor,
    0,
  );
}

export function addCartItem(
  cart: Cart,
  item: CartItem,
  quantity = 1,
): Cart {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new RangeError("Quantity must be a positive integer");
  }

  const existing = cart.items.find(
    (candidate) => candidate.variantId === item.variantId,
  );
  const nextQuantity = (existing?.quantity ?? 0) + quantity;

  if (nextQuantity > item.stock) {
    throw new RangeError("Insufficient stock");
  }

  const nextItems = existing
    ? cart.items.map((candidate) =>
        candidate.variantId === item.variantId
          ? { ...candidate, quantity: nextQuantity, stock: item.stock }
          : candidate,
      )
    : [...cart.items, { ...item, quantity }];

  return cartSchema.parse({ ...cart, items: nextItems });
}

export function updateCartQuantity(cart: Cart, itemId: string, quantity: number): Cart {
  if (!Number.isSafeInteger(quantity) || quantity < 0) {
    throw new RangeError("Quantity must be a non-negative integer");
  }

  const item = cart.items.find((candidate) => candidate.id === itemId);
  if (!item) throw new Error("Cart item was not found");
  if (quantity > item.stock) throw new RangeError("Insufficient stock");

  return cartSchema.parse({
    ...cart,
    items:
      quantity === 0
        ? cart.items.filter((candidate) => candidate.id !== itemId)
        : cart.items.map((candidate) =>
            candidate.id === itemId ? { ...candidate, quantity } : candidate,
          ),
  });
}
