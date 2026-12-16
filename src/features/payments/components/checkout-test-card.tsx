"use client";

import { useRef, useState } from "react";
import { useInteractive } from "@/components/use-interactive";
import { Check, Copy, CreditCard } from "@phosphor-icons/react";
import type { Locale } from "@/features/catalog/domain/product";

// Public sandbox fixtures from https://docs.placetopay.dev/gateway/testing-card/
const cards = [
  { number: "4110760000000081", es: "Aprobado", en: "Approved" },
  { number: "4110760000000016", es: "Rechazado", en: "Rejected" },
  { number: "4110760000000073", es: "Pendiente", en: "Pending" },
] as const;

export function CheckoutTestCard({ locale }: { locale: Locale }) {
  const es = locale === "es";
  const ready = useInteractive();
  const [index, select] = useState(0);
  const [copied, setCopied] = useState("");
  const number = cards[index].number;
  const field = useRef<HTMLInputElement>(null);
  const done = copied === number;
  async function copy() {
    try {
      await navigator.clipboard.writeText(number);
      setCopied(number);
    } catch {
      field.current?.focus();
      field.current?.select();
      setCopied("manual");
    }
  }
  return (
    <section
      aria-label={
        es ? "Datos de prueba para WebCheckout" : "WebCheckout test details"
      }
      className="min-w-0 border border-white/20 bg-[#1c2326] p-4 text-white"
    >
      <div className="flex items-center gap-2 text-sm font-bold">
        <CreditCard
          weight="duotone"
          className="shrink-0 text-[var(--signal)]"
          size={24}
        />
        {es ? "Visa de prueba para WebCheckout" : "WebCheckout test Visa"}
      </div>
      <p className="mt-2 text-sm leading-5 text-white/85">
        {es
          ? "Copia el número. En Placetopay elige tarjeta de crédito e ingresa estos datos. Usa solo datos ficticios."
          : "Copy the number. Choose credit card on Placetopay and enter these details. Use test data only."}
      </p>
      <label className="mt-3 flex flex-wrap items-center justify-between gap-1 text-xs text-white/85">
        {es ? "Resultado de prueba" : "Test result"}
        <select
          disabled={!ready}
          value={index}
          onChange={(event) => {
            select(Number(event.target.value));
            setCopied("");
          }}
          className="min-h-10 cursor-pointer rounded border border-white/30 bg-[#1c2326] px-2 text-sm font-semibold text-white"
        >
          {cards.map((card, i) => (
            <option key={card.number} value={i}>
              {card[locale]}
            </option>
          ))}
        </select>
      </label>
      <div className="my-3 flex flex-wrap items-center justify-between gap-2 border-y border-white/20 py-2">
        <input
          ref={field}
          type="text"
          readOnly
          aria-label={
            es ? "Número de la tarjeta de prueba" : "Test card number"
          }
          className="w-[16.5ch] max-w-full min-w-0 select-all bg-transparent font-mono text-base font-bold text-white"
          onFocus={(e) => e.target.select()}
          value={number}
        />
        <button
          type="button"
          onClick={copy}
          disabled={!ready}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded bg-[var(--signal)] px-2 text-xs font-bold text-black"
        >
          {done ? <Check size={16} /> : <Copy size={16} />}
          <span aria-live="polite">
            {done ? (es ? "Copiado" : "Copied") : es ? "Copiar" : "Copy"}
          </span>
        </button>
      </div>
      <dl className="flex flex-wrap gap-x-7 gap-y-1 text-xs text-white/80">
        <div>
          <dt>{es ? "Vencimiento" : "Expiry"}</dt>
          <dd className="mt-1 font-mono text-base font-bold text-white">
            12/30
          </dd>
        </div>
        <div>
          <dt>CVV</dt>
          <dd className="mt-1 font-mono text-base font-bold text-white">123</dd>
        </div>
      </dl>
      {copied === "manual" && (
        <p role="status" className="mt-2 text-xs">
          {es
            ? "Selecciona el número y cópialo manualmente."
            : "Select the number and copy it manually."}
        </p>
      )}
      {index === 2 && (
        <p className="mt-2 text-xs text-white/85">
          {es
            ? "El pago puede pasar a aprobado en segundos."
            : "The payment may become approved within seconds."}
        </p>
      )}
    </section>
  );
}
