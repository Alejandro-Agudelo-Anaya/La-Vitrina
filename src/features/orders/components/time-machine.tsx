"use client";

import { FastForward, Pause, Play } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import type { Locale } from "@/features/catalog/domain/product";

interface TimeMachineProps {
  locale: Locale;
  initialDate: string;
  initialSpeed: number;
}

export function TimeMachine({
  locale,
  initialDate,
  initialSpeed,
}: TimeMachineProps) {
  const router = useRouter();
  const [date, setDate] = useState(initialDate);
  const [speed, setSpeed] = useState<1 | 2>(initialSpeed === 2 ? 2 : 1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const action = useCallback(
    async (body: Record<string, unknown>) => {
      setBusy(true);
      setMessage(null);
      try {
        const response = await fetch("/api/simulation", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        });
        const result = await response.json();
        if (!response.ok) throw new Error("simulation");
        if (result.clock?.simulatedAt) setDate(result.clock.simulatedAt);
        if (result.result?.simulatedAt) setDate(result.result.simulatedAt);
        router.refresh();
      } catch {
        setMessage(
          locale === "es"
            ? "No pudimos actualizar el seguimiento. Revisa tu sesión e intenta de nuevo."
            : "Tracking could not be updated. Check your session and try again.",
        );
      } finally {
        setBusy(false);
      }
    },
    [router, locale],
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      void action({ action: "read" });
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [action]);

  return (
    <section className="border border-[var(--line)] bg-[var(--surface-raised)] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--action)]">
            {locale === "es" ? "Modo de paso de días" : "Time machine"}
          </p>
          <p className="mt-3 font-display text-2xl font-semibold">
            {new Intl.DateTimeFormat(locale === "es" ? "es-CO" : "en-US", {
              dateStyle: "medium",
              timeStyle: "short",
              timeZone: "America/Bogota",
            }).format(new Date(date))}
          </p>
          <p className="mt-2 text-xs text-[var(--muted)]">
            {locale === "es"
              ? "Avanza datos simulados de Vitrina; no cambia el reloj de Placetopay."
              : "Advances Vitrina simulation data; it does not change Placetopay's clock."}
          </p>
        </div>
        <div className="inline-flex border border-[var(--line)]">
          {([1, 2] as const).map((value) => (
            <button
              key={value}
              type="button"
              disabled={busy}
              onClick={() => {
                setSpeed(value);
                void action({ action: "speed", speed: value });
              }}
              className={`min-w-12 px-3 py-2 text-sm font-bold ${speed === value ? "bg-[var(--ink)] text-[var(--canvas)]" : ""}`}
            >
              x{value}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {[1, 30, 90, 365].map((days) => (
          <button
            key={days}
            type="button"
            disabled={busy}
            onClick={() => void action({ action: "jump", days })}
            className="inline-flex min-h-10 items-center gap-2 border border-[var(--line)] px-3 text-xs font-bold uppercase tracking-[0.08em] hover:border-[var(--ink)]"
          >
            <FastForward size={17} />+{days}
            {locale === "es" ? "d" : "d"}
          </button>
        ))}
      </div>
      <p className="mt-4 flex items-center gap-2 text-xs text-[var(--muted)]">
        {speed > 1 ? (
          <Play size={14} weight="fill" />
        ) : (
          <Pause size={14} weight="fill" />
        )}
        x1: 1 día/min · x2: 2 días/min
      </p>
      {message ? (
        <p role="alert" className="mt-3 text-sm text-[var(--action)]">
          {message}
        </p>
      ) : null}
    </section>
  );
}
