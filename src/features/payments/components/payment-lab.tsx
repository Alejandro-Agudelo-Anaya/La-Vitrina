"use client";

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
  ["gateway_query", "Gateway · Query internal reference"],
  ["gateway_search", "Gateway · Search reference/amount"],
  ["gateway_action", "Gateway · Transaction action"],
  ["gateway_tokenize", "Gateway · Tokenize test card"],
  ["gateway_token_query", "Gateway · Query token"],
  ["gateway_token_invalidate", "Gateway · Invalidate token"],
  ["checkout_session_partial", "WebCheckout · Partial-payment session"],
  ["checkout_session_preauthorization", "WebCheckout · Preauthorization session"],
  ["checkout_session_recurrence", "WebCheckout · Recurring-payment session"],
  ["checkout_session_subscription", "WebCheckout · Subscription/tokenization session"],
  ["checkout_session_dispersion", "WebCheckout · Dispersion session"],
  ["checkout_session_confirmation", "WebCheckout · Confirmation session"],
  ["checkout_cancel_session", "WebCheckout · Cancel session"],
  ["checkout_transaction_action", "WebCheckout · Transaction action"],
  ["checkout_collect", "WebCheckout · Collect with token"],
  ["checkout_token_invalidate", "WebCheckout · Invalidate token"],
] as const;

export function PaymentLab({ locale, authenticated }: { locale: Locale; authenticated: boolean }) {
  const [operation, setOperation] = useState<(typeof operations)[number][0]>("gateway_information");
  const [reference, setReference] = useState("");
  const [internalReference, setInternalReference] = useState("");
  const [requestId, setRequestId] = useState("");
  const [token, setToken] = useState("");
  const [action, setAction] = useState("reverse");
  const [output, setOutput] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const body: Record<string, unknown> = { operation };
    if (internalReference) body.internalReference = Number(internalReference);
    if (reference) body.reference = reference;
    if (requestId) body.requestId = Number(requestId);
    if (token) body.token = token;
    if (operation === "gateway_action" || operation === "checkout_transaction_action") body.action = action;
    const response = await fetch("/api/payments/lab", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    setBusy(false);
    if (!response.ok) setError(String(result.error ?? "Operation failed"));
    else setOutput(result.result);
  }

  if (!authenticated) {
    return <div className="border border-[var(--line)] p-7"><h2 className="font-display text-3xl font-semibold">{locale === "es" ? "Inicia sesión para usar el sandbox." : "Sign in to use the sandbox."}</h2><Link href={`/${locale}/account`} className="mt-5 inline-flex min-h-12 items-center bg-[var(--signal)] px-5 font-bold text-black">{locale === "es" ? "Entrar" : "Sign in"}</Link></div>;
  }

  const needsInternalReference = ["gateway_query", "gateway_action", "checkout_transaction_action"].includes(operation);
  const needsRequestId = operation === "checkout_cancel_session";
  const needsReference = operation === "gateway_search";
  const needsToken = operation.includes("token_") || operation === "checkout_collect";
  const needsAction = operation === "gateway_action" || operation === "checkout_transaction_action";

  return <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
    <form onSubmit={submit} className="border border-[var(--line)] p-5 sm:p-6">
      <label className="grid gap-2 text-sm font-semibold">{locale === "es" ? "Operación" : "Operation"}<select value={operation} onChange={(event) => setOperation(event.target.value as typeof operation)} className="min-h-12 border border-[var(--line)] bg-[var(--canvas)] px-3">{operations.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <div className="mt-5 grid gap-4">
        {needsInternalReference ? <label className="grid gap-2 text-sm font-semibold">Internal reference<input value={internalReference} onChange={(event) => setInternalReference(event.target.value)} inputMode="numeric" required className="min-h-12 border border-[var(--line)] bg-transparent px-3" /></label> : null}
        {needsRequestId ? <label className="grid gap-2 text-sm font-semibold">Request ID<input value={requestId} onChange={(event) => setRequestId(event.target.value)} inputMode="numeric" required className="min-h-12 border border-[var(--line)] bg-transparent px-3" /></label> : null}
        {needsReference ? <label className="grid gap-2 text-sm font-semibold">Merchant reference<input value={reference} onChange={(event) => setReference(event.target.value)} required className="min-h-12 border border-[var(--line)] bg-transparent px-3" /></label> : null}
        {needsToken ? <label className="grid gap-2 text-sm font-semibold">Sandbox token<input value={token} onChange={(event) => setToken(event.target.value)} required className="min-h-12 border border-[var(--line)] bg-transparent px-3" /></label> : null}
        {needsAction ? <label className="grid gap-2 text-sm font-semibold">Action<select value={action} onChange={(event) => setAction(event.target.value)} className="min-h-12 border border-[var(--line)] bg-[var(--canvas)] px-3">{["reverse", "refund", "process", "void", "dispersion", "checkout", "reauthorization", "confirm", "cancel"].map((item) => <option key={item}>{item}</option>)}</select></label> : null}
      </div>
      <button type="submit" disabled={busy} className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 bg-[var(--ink)] px-5 font-bold text-[var(--canvas)] disabled:opacity-50">{busy ? "Running…" : "Run sandbox operation"}<ArrowRight /></button>
      {error ? <p role="alert" className="mt-4 text-sm text-red-600">{error}</p> : null}
    </form>
    <section className="min-h-96 bg-[#101314] p-5 text-[#d8e0dc] sm:p-6"><div className="flex items-center gap-2 border-b border-white/15 pb-4 font-mono text-xs"><BracketsCurly /> Redacted response</div><pre className="mt-5 overflow-auto whitespace-pre-wrap text-xs leading-6">{output ? JSON.stringify(output, null, 2) : locale === "es" ? "Selecciona una operación y ejecuta un escenario de prueba." : "Select an operation and run a sandbox scenario."}</pre></section>
  </div>;
}
