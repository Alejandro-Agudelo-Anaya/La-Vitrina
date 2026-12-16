"use client";

import { useInteractive } from "@/components/use-interactive";
import { Minus, Plus, Trash } from "@phosphor-icons/react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import type { Locale } from "@/features/catalog/domain/product";
import { formatMoney } from "@/features/catalog/domain/money";
import {
  getCartItemCount,
  getCartTotal,
  type Cart,
} from "@/features/cart/domain/cart";

export function CartView({
  initialCart,
  locale,
}: {
  initialCart: Cart;
  locale: Locale;
}) {
  const ready = useInteractive();
  const [cart, setCart] = useState(initialCart);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const moneyLocale = locale === "es" ? "es-CO" : "en-US";

  async function updateQuantity(itemId: string, quantity: number) {
    setBusyItemId(itemId);
    setFailed(false);
    try {
      const response = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ itemId, quantity }),
      });
      const result = await response.json();
      if (response.ok) setCart(result.cart);
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusyItemId(null);
    }
  }

  if (cart.items.length === 0) {
    return (
      <section className="mx-auto grid min-h-[55vh] max-w-4xl place-items-center px-5 py-20 text-center">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--action)]">
            Vitrina / cart 00
          </p>
          <h1 className="mt-5 font-display text-5xl font-semibold sm:text-7xl">
            {locale === "es"
              ? "Tu carrito está listo para moverse."
              : "Your cart is ready to move."}
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-[var(--muted)]">
            {locale === "es"
              ? "Explora el catálogo y agrega una pieza de tu próxima rutina."
              : "Explore the catalog and add a piece of your next routine."}
          </p>
          <Link
            href={`/${locale}/shop`}
            className="mt-8 inline-flex min-h-12 items-center bg-[var(--signal)] px-5 font-bold uppercase tracking-[0.08em] text-black"
          >
            {locale === "es" ? "Ir a la tienda" : "Go to shop"}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto grid max-w-[1400px] gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[1fr_360px] lg:px-12">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--action)]">
          Vitrina / cart
        </p>
        <div className="mt-3 flex items-end justify-between border-b border-[var(--line)] pb-5">
          <h1 className="font-display text-5xl font-semibold">
            {locale === "es" ? "Tu carrito" : "Your cart"}
          </h1>
          <span className="text-sm text-[var(--muted)]">
            {getCartItemCount(cart)}{" "}
            {locale === "es"
              ? getCartItemCount(cart) === 1
                ? "producto"
                : "productos"
              : getCartItemCount(cart) === 1
                ? "item"
                : "items"}
          </span>
        </div>
        <div className="divide-y divide-[var(--line)]">
          {cart.items.map((item) => (
            <article
              key={item.id}
              className="grid grid-cols-[110px_1fr] gap-4 py-6 sm:grid-cols-[150px_1fr_auto] sm:gap-6"
            >
              <div className="relative aspect-square overflow-hidden bg-[var(--surface-raised)]">
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  sizes="150px"
                  className="object-cover"
                />
              </div>
              <div>
                <Link
                  href={`/${locale}/shop/${item.slug}`}
                  className="font-display text-xl font-semibold"
                >
                  {item.name}
                </Link>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {item.color} / {item.size}
                </p>
                <p className="mt-4 font-mono text-sm">
                  {formatMoney(item.unitPriceMinor, cart.currency, moneyLocale)}
                </p>
                <div className="mt-4 inline-flex border border-[var(--line)]">
                  <button
                    type="button"
                    className="grid size-10 place-items-center"
                    onClick={() =>
                      updateQuantity(
                        item.id,
                        Math.min(item.stock, item.quantity - 1),
                      )
                    }
                    disabled={!ready || busyItemId !== null}
                    aria-label={
                      locale === "es"
                        ? "Disminuir cantidad"
                        : "Decrease quantity"
                    }
                  >
                    <Minus />
                  </button>
                  <span className="grid min-w-10 place-items-center border-x border-[var(--line)] text-sm">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    className="grid size-10 place-items-center"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    disabled={
                      !ready ||
                      busyItemId !== null ||
                      item.quantity >= Math.min(20, item.stock)
                    }
                    aria-label={
                      locale === "es"
                        ? "Aumentar cantidad"
                        : "Increase quantity"
                    }
                  >
                    <Plus />
                  </button>
                </div>
                {item.quantity >= Math.min(20, item.stock) && (
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    {item.stock === 0
                      ? locale === "es"
                        ? "Agotado. Retíralo para continuar."
                        : "Sold out. Remove this item to proceed."
                      : locale === "es"
                        ? "Máximo disponible: " + Math.min(item.stock, 20)
                        : "Maximum available: " + Math.min(item.stock, 20)}
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={!ready || busyItemId !== null}
                className="self-start justify-self-end p-2 text-[var(--muted)] hover:text-red-500"
                onClick={() => updateQuantity(item.id, 0)}
                aria-label={
                  locale === "es"
                    ? `Eliminar ${item.name}`
                    : `Remove ${item.name}`
                }
              >
                <Trash size={20} />
              </button>
            </article>
          ))}
        </div>
      </div>

      <aside className="h-fit bg-[#111315] p-6 text-white lg:sticky lg:top-28">
        <h2 className="font-display text-2xl font-semibold">
          {locale === "es" ? "Resumen" : "Summary"}
        </h2>
        <div className="mt-6 flex justify-between border-y border-white/20 py-5 font-mono">
          <span>Total</span>
          <span>
            {formatMoney(getCartTotal(cart), cart.currency, moneyLocale)}
          </span>
        </div>
        <p className="mt-4 text-xs leading-5 text-white/55">
          {locale === "es"
            ? "Inventario y precio se validan antes del pago."
            : "Inventory and price are validated before payment."}
        </p>
        {failed && (
          <p role="alert" className="mt-3 text-red-200">
            {locale === "es"
              ? "No se pudo actualizar. Revisa el inventario e intenta de nuevo."
              : "Update failed. Check availability and try again."}
          </p>
        )}
        <Link
          aria-disabled={
            !!busyItemId ||
            cart.items.some((item) => item.quantity > item.stock)
          }
          onClick={(e) => {
            if (
              busyItemId ||
              cart.items.some((item) => item.quantity > item.stock)
            )
              e.preventDefault();
          }}
          href={`/${locale}/checkout`}
          className="aria-disabled:opacity-50 mt-6 flex min-h-12 items-center justify-center bg-[var(--signal)] px-5 text-sm font-bold uppercase tracking-[0.1em] text-black"
        >
          {locale === "es" ? "Continuar al pago" : "Continue to checkout"}
        </Link>
      </aside>
    </section>
  );
}
