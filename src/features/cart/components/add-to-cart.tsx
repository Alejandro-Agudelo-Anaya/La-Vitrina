"use client";
import { useInteractive } from "@/components/use-interactive";

import { Basket, CheckCircle } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { Locale, Product } from "@/features/catalog/domain/product";

interface AddToCartProps {
  product: Product;
  locale: Locale;
}

export function AddToCart({ product, locale }: AddToCartProps) {
  const router = useRouter();
  const availableVariants = product.variants.filter(
    (variant) => variant.stock > 0,
  );
  const [variantSku, setVariantSku] = useState(availableVariants[0]?.id ?? "");
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const interactive = useInteractive();
  const [error, setError] = useState<string | null>(null);

  async function addItem() {
    if (!variantSku) return;
    setStatus("saving");
    setError(null);

    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ variantSku, quantity: 1 }),
      });
      const result = await response.json();

      if (!response.ok) {
        setStatus("idle");
        setError(
          result.error === "stock"
            ? locale === "es"
              ? "No quedan suficientes unidades de esta talla. Revisa la cantidad en tu carrito."
              : "Not enough stock in this size. Check the quantity in your cart."
            : locale === "es"
              ? "No pudimos agregar el producto. Revisa la disponibilidad y vuelve a intentarlo."
              : "Unable to add this item. Check availability and try again.",
        );
        return;
      }

      setStatus("saved");
      router.refresh();
    } catch {
      setStatus("idle");
      setError(
        locale === "es" ? "Revisa tu conexión." : "Check your connection.",
      );
    }
  }

  return (
    <div className="mt-8 border-t border-[var(--line)] pt-6">
      <fieldset>
        <legend className="text-xs font-bold uppercase tracking-[0.16em]">
          {locale === "es" ? "Selecciona tu talla" : "Select your size"}
        </legend>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {product.variants.map((variant) => (
            <button
              key={variant.id}
              type="button"
              aria-pressed={variantSku === variant.id}
              disabled={
                !interactive || status === "saving" || variant.stock === 0
              }
              onClick={() => {
                setError(null);
                setVariantSku(variant.id);
                setStatus("idle");
              }}
              className={`min-h-12 border px-3 text-sm font-semibold transition ${
                variantSku === variant.id
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--line)] hover:border-[var(--ink)]"
              } disabled:cursor-not-allowed disabled:opacity-35 disabled:line-through`}
            >
              {variant.size}
            </button>
          ))}
        </div>
      </fieldset>

      <button
        type="button"
        onClick={addItem}
        disabled={!interactive || !variantSku || status === "saving"}
        className="mt-6 flex min-h-14 w-full items-center justify-center gap-3 bg-[var(--signal)] px-5 text-sm font-bold uppercase tracking-[0.1em] text-black transition hover:bg-[#c3ea30] disabled:cursor-wait disabled:opacity-60"
      >
        {status === "saved" ? (
          <CheckCircle size={21} weight="fill" aria-hidden="true" />
        ) : (
          <Basket size={21} aria-hidden="true" />
        )}
        {!variantSku
          ? locale === "es"
            ? "Producto agotado"
            : "Sold out"
          : status === "saving"
            ? locale === "es"
              ? "Agregando…"
              : "Adding…"
            : status === "saved"
              ? locale === "es"
                ? "Agregado al carrito"
                : "Added to cart"
              : locale === "es"
                ? "Agregar al carrito"
                : "Add to cart"}
      </button>
      {status === "saved" && (
        <button
          type="button"
          onClick={() => router.push(`/${locale}/cart`)}
          className="mt-3 min-h-12 w-full border border-current font-bold"
        >
          {locale === "es" ? "Ver carrito y pagar" : "View cart and pay"} →
        </button>
      )}
      {error ? (
        <p role="alert" className="mt-3 text-sm text-[var(--action)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
