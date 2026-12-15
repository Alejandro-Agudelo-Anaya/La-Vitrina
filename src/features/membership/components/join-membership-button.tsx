"use client";

import { ArrowRight } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { Locale } from "@/features/catalog/domain/product";

export function JoinMembershipButton({ locale, authenticated }: { locale: Locale; authenticated: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authenticated) {
    return <Link href={`/${locale}/account`} className="inline-flex min-h-12 items-center gap-3 bg-[var(--signal)] px-5 font-bold uppercase tracking-[0.08em] text-black">{locale === "es" ? "Crear cuenta o entrar" : "Create account or sign in"}<ArrowRight weight="bold" /></Link>;
  }

  async function start() {
    setBusy(true);
    setError(null);
    const response = await fetch("/api/membership/start", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale }),
    });
    const result = await response.json();
    if (!response.ok) {
      setBusy(false);
      setError(String(result.error));
      return;
    }
    if (result.processUrl) window.location.assign(result.processUrl);
    else router.push(`/${locale}/account/membership`);
  }

  return <div><button type="button" disabled={busy} onClick={start} className="inline-flex min-h-12 items-center gap-3 bg-[var(--signal)] px-5 font-bold uppercase tracking-[0.08em] text-black disabled:opacity-60">{busy ? (locale === "es" ? "Preparando membresía…" : "Preparing membership…") : "Vitrina+"}<ArrowRight weight="bold" /></button>{error ? <p role="alert" className="mt-3 text-sm text-red-400">{error}</p> : null}</div>;
}
