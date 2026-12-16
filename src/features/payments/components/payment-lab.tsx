"use client";
import { CheckoutTestCard } from "@/features/payments/components/checkout-test-card";

import { ArrowRight, BracketsCurly } from "@phosphor-icons/react";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import type { Locale } from "@/features/catalog/domain/product";

const operations = [
  ["gateway_information", "Gateway · Information"],
  ["gateway_interests", "Gateway · Interest calculation"],
  ["gateway_balance", "Gateway · Balance"],
  ["gateway_process", "Gateway · Process approved test payment"],
  ["gateway_process_rejected", "Gateway · Process rejected test payment"],
  ["gateway_process_pending", "Gateway · Process pending test payment"],
  ["gateway_checkin", "Gateway · Check-in"],
  ["gateway_confirmation", "Gateway · Confirmation"],
  ["gateway_token_pay", "Gateway · Pay by token"],
  ["gateway_query", "Gateway · Query internal reference"],
  ["gateway_search", "Gateway · Search reference/amount"],
  ["gateway_action", "Gateway · Transaction action"],
  ["gateway_tokenize", "Gateway · Tokenize test card"],
  ["gateway_token_query", "Gateway · Query token"],
  ["gateway_token_invalidate", "Gateway · Invalidate token"],
  ["checkout_session_basic", "WebCheckout · Basic"],
  ["checkout_query", "WebCheckout · Query session"],
  ["checkout_session_partial", "WebCheckout · Partial-payment session"],
  [
    "checkout_session_preauthorization",
    "WebCheckout · Preauthorization session",
  ],
  ["checkout_session_recurrence", "WebCheckout · Recurring-payment session"],
  [
    "checkout_session_subscription",
    "WebCheckout · Subscription/tokenization session",
  ],
  ["checkout_session_dispersion", "WebCheckout · Dispersion session"],
  ["checkout_session_confirmation", "WebCheckout · Confirmation session"],
  ["checkout_cancel_session", "WebCheckout · Cancel session"],
  ["checkout_transaction_action", "WebCheckout · Transaction action"],
  ["checkout_collect", "WebCheckout · Collect with token"],
  ["checkout_token_invalidate", "WebCheckout · Invalidate token"],
] as const;

const labels = [
  "Información del medio",
  "Intereses",
  "Saldo",
  "Pago aprobado",
  "Pago rechazado",
  "Pago pendiente",
  "Preautorización",
  "Pago con confirmación",
  "Pagar con token",
  "Consultar transacción",
  "Buscar por referencia y monto",
  "Acción sobre transacción",
  "Tokenizar tarjeta de prueba",
  "Consultar token",
  "Invalidar token",
  "Pago básico",
  "Consultar sesión",
  "Pago parcial",
  "Preautorización",
  "Pago recurrente",
  "Suscribir medio de pago",
  "Dispersión",
  "Pago con confirmación",
  "Cancelar sesión",
  "Acción sobre transacción",
  "Cobrar con token",
  "Invalidar token",
];
export function PaymentLab({
  locale,
  authenticated,
}: {
  locale: Locale;
  authenticated: boolean;
}) {
  const [operation, setOperation] = useState<(typeof operations)[number][0]>(
    "gateway_information",
  );
  const [reference, setReference] = useState("");
  const [internalReference, setInternalReference] = useState("");
  const [requestId, setRequestId] = useState("");
  const es = locale === "es";
  const [tokenReady, setTokenReady] = useState(false);
  const [processUrl, setProcessUrl] = useState("");
  const [authorization, setAuthorization] = useState("");
  const [total, setTotal] = useState("");
  const [action, setAction] = useState("reverse");
  const [output, setOutput] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setProcessUrl("");
    setOutput(null);
    const body: Record<string, unknown> = { operation };
    if (needsInternalReference)
      body.internalReference = Number(internalReference);
    if (needsRequestId) body.requestId = Number(requestId);
    if (needsReference) body.reference = reference;
    if (needsAction) {
      body.action = action;
      if (authorization) body.authorization = authorization;
      if (total) body.total = Number(total);
    }
    try {
      const response = await fetch("/api/payments/lab", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(
          data.error === "scope"
            ? es
              ? "Usa una referencia obtenida en este laboratorio durante la última hora."
              : "Use a reference from this lab in the past hour."
            : data.error === "token"
              ? es
                ? "Primero tokeniza una tarjeta o consulta una suscripción aprobada."
                : "Tokenize a card or query an approved subscription first."
              : data.error === "OTP"
                ? "OTP required"
                : es
                  ? "No se pudo completar la operación. Revisa los parámetros y la disponibilidad del servicio."
                  : "Operation failed. Check inputs and service availability.",
        );
        return;
      }
      const r = data.result;
      setOutput(r);
      setTokenReady(data.tokenReady);
      if (r?.requestId) setRequestId(String(r.requestId));
      if (r?.reference) setReference(r.reference);
      const t = r?.payment?.at?.(-1) ?? r;
      if (t?.internalReference)
        setInternalReference(String(t.internalReference));
      if (t?.authorization) setAuthorization(t.authorization);
      if (r?.processUrl?.startsWith("https://checkout-test.placetopay.com/"))
        setProcessUrl(r.processUrl);
    } catch {
      setError(
        es
          ? "Revisa la conexión y consulta antes de repetir un pago."
          : "Check connection and query before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!authenticated) {
    return (
      <div className="border border-[var(--line)] p-7">
        <h2 className="font-display text-3xl font-semibold">
          {locale === "es"
            ? "Inicia sesión para usar el sandbox."
            : "Sign in to use the sandbox."}
        </h2>
        <Link
          href={`/${locale}/account`}
          className="mt-5 inline-flex min-h-12 items-center bg-[var(--signal)] px-5 font-bold text-black"
        >
          {locale === "es" ? "Entrar" : "Sign in"}
        </Link>
      </div>
    );
  }

  const needsInternalReference = [
    "gateway_query",
    "gateway_action",
    "checkout_transaction_action",
  ].includes(operation);
  const needsRequestId =
    operation === "checkout_cancel_session" || operation === "checkout_query";
  const needsReference = operation === "gateway_search";
  const needsToken =
    operation.includes("token_") || operation === "checkout_collect";
  const needsAction =
    operation === "gateway_action" ||
    operation === "checkout_transaction_action";

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
      <form
        onSubmit={submit}
        className="min-w-0 border border-[var(--line)] p-5 sm:p-6"
      >
        <p className="mb-5 text-sm leading-6 text-[var(--muted)]">
          {es
            ? "Pruebas por $100.000 COP. Las referencias y los tokens quedan vinculados a esta sesión durante una hora."
            : "COP 100,000 tests. References and tokens are bound to this session for one hour."}
        </p>
        <label className="grid gap-2 text-sm font-semibold">
          {locale === "es" ? "Operación" : "Operation"}
          <select
            value={operation}
            disabled={busy}
            onChange={(event) => {
              setOperation(event.target.value as typeof operation);
              setAction("reverse");
              setError(null);
              setTotal("");
            }}
            className="min-h-12 border border-[var(--line)] bg-[var(--canvas)] px-3"
          >
            {operations.map(([value, label], i) => (
              <option key={value} value={value}>
                {es ? label.split(" · ")[0] + " · " + labels[i] : label}
              </option>
            ))}
          </select>
        </label>
        <div className="mt-5 grid gap-4">
          {needsInternalReference ? (
            <label className="grid gap-2 text-sm font-semibold">
              {es ? "Referencia interna" : "Internal reference"}
              <input
                value={internalReference}
                onChange={(event) => setInternalReference(event.target.value)}
                inputMode="numeric"
                required
                className="min-h-12 border border-[var(--line)] bg-transparent px-3"
              />
            </label>
          ) : null}
          {needsRequestId ? (
            <label className="grid gap-2 text-sm font-semibold">
              Request ID
              <input
                value={requestId}
                onChange={(event) => setRequestId(event.target.value)}
                inputMode="numeric"
                required
                className="min-h-12 border border-[var(--line)] bg-transparent px-3"
              />
            </label>
          ) : null}
          {needsReference ? (
            <label className="grid gap-2 text-sm font-semibold">
              {es ? "Referencia del comercio" : "Merchant reference"}
              <input
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                required
                className="min-h-12 border border-[var(--line)] bg-transparent px-3"
              />
            </label>
          ) : null}
          {needsToken && (
            <p className="text-sm">
              {tokenReady
                ? es
                  ? "Token de prueba disponible"
                  : "Test token available"
                : es
                  ? "Se usará el último token guardado. Primero tokeniza o consulta la suscripción."
                  : "Uses your last saved token. Tokenize or query a subscription first."}
            </p>
          )}
          {needsAction && (
            <>
              {operation === "gateway_action" && (
                <label className="grid gap-2 text-sm">
                  {es ? "Autorización" : "Authorization"}
                  <input
                    className="min-h-12 border border-[var(--line)] px-3"
                    value={authorization}
                    onChange={(e) => setAuthorization(e.target.value)}
                  />
                </label>
              )}
              <label className="grid gap-2 text-sm">
                {es
                  ? "Monto en COP, si aplica"
                  : "Amount in COP, if applicable"}
                <input
                  className="min-h-12 border border-[var(--line)] px-3"
                  min="0"
                  type="number"
                  value={total}
                  onChange={(e) => setTotal(e.target.value)}
                  required={["checkout", "reauthorization"].includes(action)}
                />
              </label>
            </>
          )}
          {needsAction ? (
            <label className="grid gap-2 text-sm font-semibold">
              {es ? "Acción" : "Action"}
              <select
                value={action}
                onChange={(event) => setAction(event.target.value)}
                className="min-h-12 border border-[var(--line)] bg-[var(--canvas)] px-3"
              >
                {(operation === "checkout_transaction_action"
                  ? [
                      "reverse",
                      "reauthorization",
                      "checkout",
                      "confirm",
                      "cancel",
                    ]
                  : [
                      "reverse",
                      "refund",
                      "process",
                      "void",
                      "dispersion",
                      "checkout",
                      "reauthorization",
                      "confirm",
                      "cancel",
                    ]
                ).map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
        <button
          type="submit"
          disabled={busy}
          className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 bg-[var(--ink)] px-5 font-bold text-[var(--canvas)] disabled:opacity-50"
        >
          {busy
            ? es
              ? "Procesando…"
              : "Running…"
            : es
              ? "Ejecutar prueba"
              : "Run sandbox operation"}
          <ArrowRight />
        </button>
        {error ? (
          <p role="alert" className="mt-4 text-sm text-red-600">
            {error}
          </p>
        ) : null}
      </form>
      <section
        aria-live="polite"
        className="min-w-0 min-h-96 bg-[#101314] p-5 text-[#d8e0dc] sm:p-6"
      >
        <div className="flex items-center gap-2 border-b border-white/15 pb-4 font-mono text-xs">
          <BracketsCurly />{" "}
          {es ? "Respuesta sin datos sensibles" : "Redacted response"}
        </div>
        {processUrl && (
          <div className="mt-5">
            <CheckoutTestCard locale={locale} />
          </div>
        )}
        {processUrl && (
          <a
            className="mt-5 inline-flex min-h-12 items-center bg-[var(--signal)] px-4 font-bold text-black"
            href={processUrl}
            rel="noopener noreferrer"
            target="_blank"
          >
            {es
              ? "Abrir WebCheckout en otra pestaña"
              : "Open WebCheckout in a new tab"}{" "}
            ↗
          </a>
        )}
        {requestId && (
          <p className="mt-4 text-sm">
            {es
              ? "Para verificar o cancelar, selecciona la operación con el ID"
              : "To query or cancel select the operation with ID"}{" "}
            {requestId}
          </p>
        )}
        <pre className="mt-5 overflow-auto whitespace-pre-wrap break-all text-xs leading-6">
          {output
            ? JSON.stringify(output, null, 2)
            : locale === "es"
              ? "Selecciona una operación y ejecuta un escenario de prueba."
              : "Select an operation and run a sandbox scenario."}
        </pre>
      </section>
    </div>
  );
}
