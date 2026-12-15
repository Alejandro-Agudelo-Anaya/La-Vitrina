"use client";

import { ArrowRight, LockKey } from "@phosphor-icons/react";
import { useState, type FormEvent } from "react";

import { formatMoney } from "@/features/catalog/domain/money";
import type { Locale } from "@/features/catalog/domain/product";
import type { Cart } from "@/features/cart/domain/cart";
import { getCartTotal } from "@/features/cart/domain/cart";

export function CheckoutForm({ cart, locale }: { cart: Cart; locale: Locale }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const moneyLocale = locale === "es" ? "es-CO" : "en-US";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSubmitting(true);
    setError(null);
    const response = await fetch("/api/checkout/start", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        idempotencyKey: crypto.randomUUID(),
        locale,
        customer: {
          firstName: data.get("firstName"),
          lastName: data.get("lastName"),
          documentId: data.get("documentId"),
          email: String(data.get("email") || "") || undefined,
          phone: data.get("phone"),
        },
        address: {
          lineOne: data.get("lineOne"),
          city: data.get("city"),
          stateRegion: data.get("stateRegion"),
          postalCode: String(data.get("postalCode") || "") || undefined,
          country: "CO",
        },
      }),
    });
    const result = await response.json();
    if (!response.ok) {
      setSubmitting(false);
      setError(String(result.error ?? "Checkout failed"));
      return;
    }
    window.location.assign(result.processUrl);
  }

  const field = (name: string, label: string, type = "text", required = true) => (
    <label className="grid gap-2 text-sm font-semibold">{label}<input name={name} type={type} required={required} className="min-h-12 border border-[var(--line)] bg-transparent px-4 outline-none focus:border-[var(--ink)]" /></label>
  );

  return (
    <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[1fr_380px]">
      <section>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--action)]">{locale === "es" ? "Entrega y contacto" : "Delivery and contact"}</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {field("firstName", locale === "es" ? "Nombres" : "First name")}
          {field("lastName", locale === "es" ? "Apellidos" : "Last name")}
          {field("documentId", locale === "es" ? "Cédula" : "Document ID")}
          {field("phone", locale === "es" ? "Teléfono" : "Phone", "tel")}
          <div className="sm:col-span-2">{field("email", locale === "es" ? "Correo para esta compra (opcional)" : "Order email (optional)", "email", false)}</div>
          <div className="sm:col-span-2">{field("lineOne", locale === "es" ? "Dirección" : "Address")}</div>
          {field("city", locale === "es" ? "Ciudad" : "City")}
          {field("stateRegion", locale === "es" ? "Departamento" : "State / region")}
          {field("postalCode", locale === "es" ? "Código postal (opcional)" : "Postal code (optional)", "text", false)}
        </div>
      </section>
      <aside className="h-fit bg-[var(--ink)] p-6 text-[var(--canvas)] lg:sticky lg:top-28">
        <h2 className="font-display text-2xl font-semibold">{locale === "es" ? "Pago seguro" : "Secure checkout"}</h2>
        <p className="mt-3 text-sm leading-6 text-white/60">{locale === "es" ? "Al continuar, irás al pago alojado por Placetopay. Vitrina confirma el resultado por servidor antes de cerrar el pedido." : "You will continue to Placetopay-hosted payment. Vitrina verifies the server result before completing the order."}</p>
        <div className="mt-6 flex justify-between border-y border-white/20 py-5 font-mono"><span>Total</span><span>{formatMoney(getCartTotal(cart), cart.currency, moneyLocale)}</span></div>
        {error ? <p role="alert" className="mt-4 text-sm text-red-300">{error}</p> : null}
        <button type="submit" disabled={submitting} className="mt-6 flex min-h-14 w-full items-center justify-center gap-3 bg-[var(--signal)] px-5 text-sm font-bold uppercase tracking-[0.1em] text-black disabled:opacity-50"><LockKey weight="fill" />{submitting ? (locale === "es" ? "Preparando pago…" : "Preparing payment…") : (locale === "es" ? "Continuar a pago" : "Continue to payment")}<ArrowRight weight="bold" /></button>
      </aside>
    </form>
  );
}
