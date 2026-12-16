"use client";
import { CheckoutTestCard } from "@/features/payments/components/checkout-test-card";

import {
  ArrowRight,
  ArrowsClockwise,
  CreditCard,
  Globe,
} from "@phosphor-icons/react";
import { useInteractive } from "@/components/use-interactive";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import type { Locale } from "@/features/catalog/domain/product";
import { formatMoney } from "@/features/catalog/domain/money";

const primary =
  "inline-flex w-full min-h-12 cursor-pointer items-center justify-center gap-2 bg-[var(--signal)] px-4 py-3 font-bold text-black disabled:cursor-wait disabled:opacity-60";
const secondary =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 border border-[var(--line)] px-4 text-sm font-bold hover:bg-[var(--surface-raised)] disabled:opacity-60";
async function send(data: Record<string, unknown>) {
  const response = await fetch("/api/membership/start", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Review");
  return response.json();
}

export function MembershipSync() {
  const router = useRouter();
  useEffect(() => {
    let live = true;
    function sync() {
      if (document.visibilityState === "visible")
        void send({ kind: "sync" })
          .then((data) => {
            if (live && data.attempts > data.errors) router.refresh();
          })
          .catch(() => {});
    }
    sync();
    const timer = window.setInterval(sync, 300000);
    document.addEventListener("visibilitychange", sync);
    return () => {
      live = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [router]);
  return null;
}

type Props = {
  locale: Locale;
  amount: number;
  currency: string;
  manage?: boolean;
  auto?: boolean;
  period?: string;
  pending?: string | null;
  processUrl?: string;
  changed?: boolean;
};
export function JoinMembershipButton({
  locale,
  amount,
  currency,
  manage,
  auto,
  period,
  pending,
  processUrl,
  changed,
}: Props) {
  const ready = useInteractive();
  const es = locale === "es";
  const price = formatMoney(amount, currency, es ? "es-CO" : "en-US") + " COP";
  const [gateway, setGateway] = useState(true);
  const [consent, setConsent] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const router = useRouter();
  const account = "/" + locale + "/account/membership";
  async function submit(kind: string) {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      const result = await send({
        locale,
        kind,
        consent,
        amount,
        currency,
        period,
        confirm,
      });
      if (result.processUrl) {
        window.location.assign(result.processUrl);
        return;
      }
      if (result.orderId) {
        router.push(account + "/result?order=" + result.orderId);
        return;
      }
      setConfirm(false);
      setConsent(false);
      router.refresh();
      setBusy(false);
    } catch {
      setError(true);
      setBusy(false);
      router.refresh();
    }
  }
  const status = (
    <div aria-live="polite">
      {error && (
        <p role="alert" className="mt-2 text-sm text-[var(--action)]">
          {es
            ? "No se pudo completar. Revisa el plan y el historial antes de reintentar."
            : "Unable to complete. Check your plan and history before trying again."}
        </p>
      )}
      {busy && (
        <p className="py-2 text-sm">
          {es ? "Consultando a Placetopay…" : "Contacting Placetopay…"}
        </p>
      )}
    </div>
  );
  if (pending)
    return (
      <div className="grid gap-3">
        <p>
          {es
            ? "Hay un pago en curso. Consulta su estado antes de iniciar otro."
            : "A payment is in progress. Check it before starting another."}
        </p>
        {processUrl && <CheckoutTestCard locale={locale} />}
        {processUrl && (
          <a className={primary} href={processUrl}>
            {es ? "Continuar en Placetopay" : "Resume in Placetopay"}
          </a>
        )}
        <Link className={secondary} href={account + "/result?order=" + pending}>
          {es ? "Consultar estado" : "Check status"}
        </Link>
        {auto && (
          <button
            className={secondary}
            disabled={!ready || busy}
            onClick={() => submit("stop")}
          >
            {es ? "Detener futuros cobros" : "Stop future charges"}
          </button>
        )}
        {status}
      </div>
    );
  if (manage && auto)
    return (
      <div className="grid gap-4">
        <p className="inline-flex items-center gap-2 font-bold">
          <ArrowsClockwise size={22} />
          {changed
            ? es
              ? "Autopago pausado por cambio de precio"
              : "Autopay paused after price change"
            : es
              ? "Autopago activo"
              : "Autopay on"}
        </p>
        <p className="text-sm leading-6 text-[var(--muted)]">
          {es
            ? "Al desactivarlo, borramos el token de Vitrina. Mantienes el acceso hasta el final del período pagado."
            : "Turning it off removes the token from Vitrina. You keep access through the paid period."}
        </p>
        <button
          className={secondary}
          disabled={!ready || busy}
          onClick={() => submit("stop")}
        >
          {es ? "Desactivar autopago" : "Turn off autopay"}
        </button>
        {!changed && (
          <details className="border-t border-[var(--line)] pt-4 text-sm">
            <summary className="cursor-pointer font-bold">
              {es ? "Probar una renovación" : "Test a renewal"}
            </summary>
            <p className="my-3 leading-6">
              {es
                ? "Usa el token guardado para pagar un mes adicional ahora en el sandbox. Verás una segunda factura si se aprueba."
                : "Use the saved token to pay for one extra month now in the sandbox. Approval adds another invoice."}
            </p>
            <button
              className={secondary}
              disabled={!ready || busy}
              onClick={() => (confirm ? submit("test") : setConfirm(true))}
            >
              {confirm
                ? es
                  ? "Confirmar " + price
                  : "Confirm " + price
                : es
                  ? "Probar con el token"
                  : "Test saved token"}
            </button>
            {confirm && (
              <button
                className="min-h-11 px-4 underline"
                onClick={() => setConfirm(false)}
              >
                {es ? "Volver" : "Back"}
              </button>
            )}
          </details>
        )}
        {status}
      </div>
    );
  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit(manage ? "enable" : gateway ? "gateway" : "web");
      }}
    >
      {!manage && (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-bold">
            {es ? "Elige cómo pagar" : "Choose how to pay"}
          </legend>
          {[true, false].map((direct) => (
            <label
              key={String(direct)}
              className={
                "flex cursor-pointer items-center gap-3 border p-3 " +
                (gateway === direct
                  ? "border-[var(--ink)] bg-[var(--surface-raised)]"
                  : "border-[var(--line)]")
              }
            >
              <input
                type="radio"
                disabled={!ready || busy}
                name="channel"
                checked={gateway === direct}
                onChange={() => {
                  setGateway(direct);
                  setConsent(false);
                }}
              />
              {direct ? <CreditCard size={24} /> : <Globe size={24} />}
              <span className="text-sm font-bold">
                {direct ? "API Gateway" : "Web Checkout"}
                <span className="block text-xs font-normal leading-5 text-[var(--muted)]">
                  {direct
                    ? es
                      ? "Visa de prueba •••• 0081 · Autopago"
                      : "Test Visa •••• 0081 · Autopay"
                    : es
                      ? "Pago alojado · Autopago opcional"
                      : "Hosted payment · Optional autopay"}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
      {!gateway && <CheckoutTestCard locale={locale} />}
      {manage && (
        <p className="text-sm">
          {es
            ? "Activa el autopago con la Visa de prueba •••• 0081. Hoy no se cobra."
            : "Enable autopay with test Visa •••• 0081. No charge today."}
        </p>
      )}
      <label className="flex cursor-pointer gap-3 text-sm leading-6">
        <input
          type="checkbox"
          disabled={!ready || busy}
          required={gateway}
          className="mt-1 size-4 shrink-0"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
        <span>
          {es
            ? "Autorizo guardar el medio como token y renovar por " +
              price +
              " al mes hasta que desactive el autopago."
            : "I authorize a saved payment token and monthly renewals of " +
              price +
              " until I turn off autopay."}
        </span>
      </label>
      <button className={primary} disabled={!ready || busy}>
        {manage
          ? es
            ? "Activar autopago"
            : "Enable autopay"
          : gateway
            ? es
              ? "Pagar y activar"
              : "Pay and activate"
            : es
              ? "Ir a Placetopay"
              : "Go to Placetopay"}
        <ArrowRight weight="bold" />
      </button>
      <p className="text-xs leading-5 text-[var(--muted)]">
        {es ? "Sandbox · Sin dinero real. " : "Sandbox · No real funds. "}
        {!gateway &&
          (es
            ? "Usa solo datos de prueba. Sin token, el plan termina al mes."
            : "Use test data only. Without a token the plan ends after one month.")}
      </p>
      {status}
    </form>
  );
}
