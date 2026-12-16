"use client";

import { focusField } from "@/features/auth/domain/form-feedback";
import { useInteractive } from "@/components/use-interactive";
import { ArrowRight } from "@phosphor-icons/react";

import { useState, type FormEvent } from "react";

import type { Locale } from "@/features/catalog/domain/product";

export function LoginForm({ locale }: { locale: Locale }) {
  const ready = useInteractive();
  const es = locale === "es";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [showPassword, toggle] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || submitting) return;
    setAttempted(true);
    if (!username.trim() || !password) {
      focusField(
        event.currentTarget,
        !username.trim() ? "username" : "password",
      );
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!response.ok) {
        setSubmitting(false);
        setError(
          response.status !== 401
            ? es
              ? "El inicio de sesión no está disponible. Intenta de nuevo en unos minutos."
              : "Sign-in is unavailable. Try again in a few minutes."
            : es
              ? "No pudimos iniciar sesión. Revisa el usuario y la contraseña."
              : "We couldn't sign you in. Check your username and password.",
        );
        return;
      }
      const { cartNotice } = await response.json();
      const review = cartNotice === "adjusted" || cartNotice === "deferred";
      window.location.replace(
        "/" + locale + (review ? "/cart?notice=" + cartNotice : "/account"),
      );
    } catch {
      setSubmitting(false);
      setError(
        es
          ? "Revisa tu conexión e intenta de nuevo."
          : "Check your connection and try again.",
      );
    }
  }

  return (
    <form noValidate onSubmit={submit} className="grid gap-5">
      <label className="grid gap-2 text-sm font-semibold">
        {locale === "es" ? "Usuario" : "Username"}
        <input
          name="username"
          aria-invalid={attempted && !username.trim()}
          aria-describedby={
            attempted && !username.trim() ? "missing-username" : undefined
          }
          value={username}
          onChange={(event) => {
            setError(null);
            setUsername(event.target.value);
          }}
          autoComplete="username"
          required
          className="min-w-0 w-full aria-invalid:border-[var(--action)] min-h-12 border border-[var(--line)] bg-transparent px-4"
        />
        {attempted && !username.trim() && (
          <span
            id="missing-username"
            role="alert"
            className="text-[var(--action)]"
          >
            {es ? "Escribe tu usuario." : "Enter your username."}
          </span>
        )}
      </label>
      <label className="grid gap-2 text-sm font-semibold">
        {locale === "es" ? "Contraseña" : "Password"}
        <input
          type={showPassword ? "text" : "password"}
          name="password"
          aria-invalid={attempted && !password}
          aria-describedby={
            attempted && !password ? "missing-password" : undefined
          }
          value={password}
          onChange={(event) => {
            setError(null);
            setPassword(event.target.value);
          }}
          autoComplete="current-password"
          required
          className="min-w-0 w-full aria-invalid:border-[var(--action)] min-h-12 border border-[var(--line)] bg-transparent px-4"
        />
        {attempted && !password && (
          <span
            id="missing-password"
            role="alert"
            className="text-[var(--action)]"
          >
            {es ? "Escribe tu contraseña." : "Enter your password."}
          </span>
        )}
      </label>
      <label className="flex gap-2 items-center text-sm cursor-pointer w-fit">
        <input
          type="checkbox"
          className="size-4"
          checked={showPassword}
          onChange={(event) => toggle(event.target.checked)}
        />
        {es ? "Mostrar contraseña" : "Show password"}
      </label>
      {error ? (
        <p role="alert" className="text-sm text-[var(--action)]">
          {error}
        </p>
      ) : null}
      <button
        disabled={!ready || submitting}
        className="mt-2 inline-flex min-h-12 items-center justify-center gap-2 bg-[var(--ink)] px-5 font-bold text-[var(--canvas)] disabled:opacity-50"
      >
        {submitting
          ? locale === "es"
            ? "Entrando…"
            : "Signing in…"
          : locale === "es"
            ? "Entrar"
            : "Sign in"}
        <ArrowRight />
      </button>
    </form>
  );
}
