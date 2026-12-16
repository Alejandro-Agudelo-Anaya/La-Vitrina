"use client";
import { CheckoutTestCard } from "@/features/payments/components/checkout-test-card";
import Link from "next/link";
import { z } from "zod";
import { profileSchema } from "@/features/auth/domain/registration";
import {
  fieldErrors,
  focusField,
  type FieldErrors,
  type FieldName,
} from "@/features/auth/domain/form-feedback";
import { useInteractive } from "@/components/use-interactive";

import { ArrowRight, LockKey } from "@phosphor-icons/react";
import { useRef, useState, type FormEvent } from "react";

import { formatMoney } from "@/features/catalog/domain/money";
import type { Locale } from "@/features/catalog/domain/product";
import type { Cart } from "@/features/cart/domain/cart";
import { getCartTotal } from "@/features/cart/domain/cart";

export function CheckoutForm({
  cart,
  locale,
  defaults,
}: {
  cart: Cart;
  locale: Locale;
  defaults?: Record<string, string>;
}) {
  const [submitting, setSubmitting] = useState(false);
  const interactive = useInteractive();
  const [issues, setIssues] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const es = locale === "es";
  const attempt = useRef("");
  const [method, setMethod] = useState("webcheckout");
  const gateway = method === "gateway";
  const moneyLocale = locale === "es" ? "es-CO" : "en-US";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !interactive) return;
    const data = new FormData(event.currentTarget);
    setError(null);
    const input = profileSchema
      .extend({ email: gateway ? z.email() : z.email().optional() })
      .safeParse({
        ...Object.fromEntries(data),
        email: String(data.get("email") ?? "").trim() || undefined,
        address: Object.fromEntries(data),
      });
    if (!input.success) {
      const errors = fieldErrors(input.error, locale);
      setIssues(errors);
      focusField(event.currentTarget, Object.keys(errors)[0]);
      return;
    }
    const { address, ...customer } = input.data;
    setIssues({});
    setSubmitting(true);
    try {
      attempt.current ||= crypto.randomUUID();
      const response = await fetch("/api/checkout/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: attempt.current,
          method,
          scenario: data.get("scenario") || "approved",
          expectedTotal: getCartTotal(cart),
          locale,
          customer,
          address,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setSubmitting(false);
        if (response.status === 400) attempt.current = "";
        setError(
          result.error === "invalid"
            ? es
              ? "Revisa tus datos de contacto y entrega."
              : "Check your contact and delivery details."
            : result.error === "cart"
              ? es
                ? "Cambió el precio o la disponibilidad. Revisa el carrito."
                : "Price or availability changed. Review your cart."
              : es
                ? "No pudimos iniciar el pago. Revisa tu pedido e intenta de nuevo."
                : "Unable to start payment. Check your order and try again.",
        );
        return;
      }
      window.location.assign(result.processUrl);
    } catch {
      setError(
        es
          ? "Se perdió la conexión. Vuelve a pulsar el botón para recuperar este intento."
          : "Connection lost. Submit again to recover this attempt.",
      );
      setSubmitting(false);
    }
  }

  const field = (
    name: FieldName,
    label: string,
    type = "text",
    required = true,
  ) => (
    <div className="grid min-w-0 content-start gap-2 text-sm font-semibold">
      <label htmlFor={"contact-" + name}>{label}</label>
      <input
        defaultValue={defaults?.[name]}
        id={"contact-" + name}
        aria-invalid={Boolean(issues[name])}
        aria-describedby={issues[name] ? "issue-" + name : undefined}
        onChange={() => {
          if (issues[name]) setIssues((old) => ({ ...old, [name]: undefined }));
        }}
        inputMode={name === "documentId" ? "numeric" : undefined}
        placeholder={
          name === "documentId"
            ? "12345678"
            : name === "phone"
              ? "3001234567"
              : undefined
        }
        name={name}
        type={type}
        required={required}
        className="w-full min-w-0 scroll-mt-32 min-h-12 aria-invalid:border-[var(--action)] focus:ring-2 focus:ring-[var(--ink)] border border-[var(--line)] bg-transparent px-4 outline-none focus:border-[var(--ink)]"
      />
      {issues[name] && (
        <span
          role="alert"
          id={"issue-" + name}
          className="text-[var(--action)]"
        >
          {issues[name]}
        </span>
      )}
    </div>
  );

  return (
    <form
      noValidate
      onSubmit={submit}
      className="grid gap-10 lg:grid-cols-[1fr_380px]"
    >
      <section>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--action)]">
          {locale === "es" ? "Entrega y contacto" : "Delivery and contact"}
        </p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {field("firstName", locale === "es" ? "Nombres" : "First name")}
          {field("lastName", locale === "es" ? "Apellidos" : "Last name")}
          {field("documentId", locale === "es" ? "Cédula" : "Document ID")}
          {field("phone", locale === "es" ? "Teléfono" : "Phone", "tel")}
          <div className="sm:col-span-2">
            {field(
              "email",
              gateway
                ? es
                  ? "Correo del pagador"
                  : "Payer email"
                : es
                  ? "Correo (opcional)"
                  : "Email (optional)",
              "email",
              gateway,
            )}
          </div>
          <div className="sm:col-span-2">
            {field("lineOne", locale === "es" ? "Dirección" : "Address")}
          </div>
          {field("city", locale === "es" ? "Ciudad" : "City")}
          {field(
            "stateRegion",
            locale === "es" ? "Departamento" : "State / region",
          )}
          {field(
            "postalCode",
            locale === "es"
              ? "Código postal (opcional)"
              : "Postal code (optional)",
            "text",
            false,
          )}
        </div>
        <fieldset
          className="mt-9 grid gap-3"
          disabled={!interactive || submitting}
        >
          <legend className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-[var(--action)]">
            {es ? "Método de pago · Pruebas" : "Payment method · Sandbox"}
          </legend>
          {[
            [
              "webcheckout",
              "WebCheckout",
              es
                ? "Completa el pago en Placetopay y regresa a la tienda."
                : "Pay on Placetopay and return to the store.",
            ],
            [
              "partial",
              es
                ? "WebCheckout · Pago parcial"
                : "WebCheckout · Partial payment",
              es
                ? "Combina medios de pago hasta cubrir el total."
                : "Combine methods to cover the total.",
            ],
            [
              "gateway",
              "API Gateway",
              es
                ? "Paga aquí con una tarjeta de prueba del servidor."
                : "Pay here with a server-side test card.",
            ],
          ].map(([key, title, note]) => (
            <label
              key={key}
              className={`flex cursor-pointer items-start gap-4 border p-4 ${method === key ? "border-[var(--ink)] bg-[var(--surface)]" : "border-[var(--line)]"}`}
            >
              <input
                className="mt-1 size-5 accent-[var(--ink)]"
                type="radio"
                name="method"
                value={key}
                checked={method === key}
                onChange={() => {
                  setMethod(key);
                  setIssues((old) => ({ ...old, email: undefined }));
                  setError(null);
                }}
              />
              <span className="grid gap-1">
                <strong>{title}</strong>
                <span className="text-sm text-[var(--muted)]">{note}</span>
              </span>
            </label>
          ))}
          {gateway && (
            <label className="grid gap-2 text-sm font-bold">
              {es ? "Escenario de prueba" : "Test scenario"}
              <select
                name="scenario"
                className="min-h-12 border border-[var(--line)] bg-[var(--surface)] px-3"
              >
                <option value="approved">
                  {es ? "Aprobado" : "Approved"} · •••• 0081
                </option>
                <option value="pending">
                  {es ? "Pendiente" : "Pending"} · •••• 0073
                </option>
                <option value="rejected">
                  {es ? "Rechazado" : "Rejected"} · •••• 0016
                </option>
              </select>
            </label>
          )}
        </fieldset>
      </section>
      <aside className="min-w-0 h-fit bg-[#111315] p-4 sm:p-6 text-white">
        <h2 className="font-display text-2xl font-semibold">
          {locale === "es" ? "Pago seguro" : "Secure checkout"}
        </h2>
        {gateway && (
          <p className="mt-3 text-sm leading-6 text-white/80">
            {es
              ? "Entorno de pruebas. Usa solo datos ficticios. No se mueve dinero real."
              : "Test environment. Only use fictional data. No real money moves."}
          </p>
        )}
        <ul className="mt-6 grid gap-3 text-sm">
          {cart.items.map((item) => (
            <li className="flex justify-between gap-4" key={item.id}>
              <span>
                {item.quantity} × {item.name} · {item.size}
              </span>
              <span className="shrink-0">
                {formatMoney(
                  item.quantity * item.unitPriceMinor,
                  cart.currency,
                  moneyLocale,
                )}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex justify-between border-y border-white/20 py-5 font-mono">
          <span>Total</span>
          <span>
            {formatMoney(getCartTotal(cart), cart.currency, moneyLocale)}
          </span>
        </div>
        {!gateway && (
          <div className="mt-5">
            <CheckoutTestCard locale={locale} />
          </div>
        )}
        {error ? (
          <p role="alert" className="mt-4 text-sm text-red-300">
            {error}{" "}
            <Link
              className="underline text-white"
              href={"/" + locale + "/cart"}
            >
              {es ? "Ver carrito" : "View cart"}
            </Link>
          </p>
        ) : null}
        <button
          type="submit"
          disabled={!interactive || submitting}
          className="mt-6 flex min-h-14 w-full items-center justify-center gap-3 bg-[var(--signal)] px-5 text-sm font-bold uppercase tracking-[0.1em] text-black disabled:opacity-50"
        >
          <LockKey weight="fill" />
          {submitting
            ? locale === "es"
              ? "Preparando pago…"
              : "Preparing payment…"
            : gateway
              ? es
                ? "Probar pago directo"
                : "Test direct payment"
              : es
                ? "Ir a Placetopay"
                : "Go to Placetopay"}
          <ArrowRight weight="bold" />
        </button>
      </aside>
    </form>
  );
}
