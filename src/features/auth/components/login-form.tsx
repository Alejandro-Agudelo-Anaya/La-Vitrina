"use client";

import { ArrowRight } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import type { Locale } from "@/features/catalog/domain/product";

export function LoginForm({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const result = await response.json();
    setSubmitting(false);
    if (!response.ok) {
      setError(String(result.error));
      return;
    }
    router.push(`/${locale}/account`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      <label className="grid gap-2 text-sm font-semibold">{locale === "es" ? "Usuario" : "Username"}<input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required className="min-h-12 border border-[var(--line)] bg-transparent px-4" /></label>
      <label className="grid gap-2 text-sm font-semibold">{locale === "es" ? "Contraseña" : "Password"}<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required className="min-h-12 border border-[var(--line)] bg-transparent px-4" /></label>
      {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}
      <button disabled={submitting} className="mt-2 inline-flex min-h-12 items-center justify-center gap-2 bg-[var(--ink)] px-5 font-bold text-[var(--canvas)] disabled:opacity-50">{submitting ? (locale === "es" ? "Entrando…" : "Signing in…") : (locale === "es" ? "Entrar" : "Sign in")}<ArrowRight /></button>
    </form>
  );
}
