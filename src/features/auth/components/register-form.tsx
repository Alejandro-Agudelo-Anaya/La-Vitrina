"use client";

import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";

import { useLayoutEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import { useInteractive } from "@/components/use-interactive";
import {
  fieldErrors,
  focusField,
  type FieldErrors,
} from "../domain/form-feedback";
import { profileSchema, registrationSchema } from "../domain/registration";
import type { Locale } from "@/features/catalog/domain/product";

const initialValues = {
  firstName: "",
  lastName: "",
  documentId: "",
  phone: "",
  lineOne: "",
  city: "",
  stateRegion: "",
  postalCode: "",
  username: "",
  password: "",
  passwordConfirmation: "",
};

export function RegisterForm({ locale }: { locale: Locale }) {
  const [visible, toggle] = useState(false);
  const [step, setStep] = useState(1);
  // Move focus when the step mounts, before fast typing can reach another input.
  const formRef = useRef<HTMLFormElement>(null);
  const previousStep = useRef(step);
  useLayoutEffect(() => {
    if (previousStep.current !== step && formRef.current)
      focusField(formRef.current, step === 2 ? "username" : "firstName");
    previousStep.current = step;
  }, [step]);
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [issues, setIssues] = useState<FieldErrors>({});
  const es = locale === "es";
  const ready = useInteractive();
  function update(name: keyof typeof initialValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setIssues((current) => ({
      ...current,
      [name]: undefined,
      ...(name === "password" ? { passwordConfirmation: undefined } : {}),
    }));
    setError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !ready) return;
    const form = event.currentTarget;
    const { lineOne, city, stateRegion, postalCode, ...rest } = values;
    const payload = {
      ...rest,
      address: { lineOne, city, stateRegion, postalCode, country: "CO" },
      locale,
    };
    const result = (step === 1 ? profileSchema : registrationSchema).safeParse(
      payload,
    );
    setError(null);
    if (!result.success) {
      const errors = fieldErrors(result.error, locale);
      const first = Object.keys(errors)[0];
      if (!["username", "password", "passwordConfirmation"].includes(first))
        setStep(1);
      setIssues(errors);
      focusField(form, first);
      return;
    }
    setIssues({});
    if (step === 1) {
      setStep(2);
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        setSubmitting(false);
        if (response.status === 409) {
          setIssues({
            username: es
              ? "Ese usuario ya está en uso. Prueba con otro nombre o inicia sesión."
              : "That username is taken. Choose another or sign in.",
          });
          focusField(form, "username");
        } else {
          setError(
            es
              ? "No pudimos crear la cuenta. Conservamos tus datos en el formulario para que lo intentes de nuevo."
              : "We couldn't create your account. Your details are still here. Please try again.",
          );
        }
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
          ? "Revisa tu conexión e intenta crear la cuenta de nuevo."
          : "Check your connection and try signing up again.",
      );
    }
  }

  const hints: Partial<Record<keyof typeof initialValues, string>> = {
    phone: es ? "Ejemplo: +57 300 123 4567" : "Example: +57 300 123 4567",
    password: es ? "Mínimo 10 caracteres." : "At least 10 characters.",
    username: es
      ? "De 3 a 30 caracteres. Ejemplo: ana.sport"
      : "3–30 characters. Example: ana.sport",
  };
  const field = (
    name: keyof typeof initialValues,
    label: string,
    type = "text",
  ) => (
    <div className="grid min-w-0 content-start gap-2 text-sm">
      <label htmlFor={"signup-" + name} className="font-semibold">
        {label}
      </label>
      <input
        id={"signup-" + name}
        name={name}
        type={type === "password" && visible ? "text" : type}
        value={values[name]}
        onChange={(event) => update(name, event.target.value)}
        required={name !== "postalCode"}
        aria-invalid={Boolean(issues[name])}
        aria-describedby={
          issues[name] || hints[name] ? "help-" + name : undefined
        }
        autoComplete={
          name === "username"
            ? "username"
            : type === "password"
              ? "new-password"
              : name === "phone"
                ? "tel"
                : undefined
        }
        inputMode={name === "documentId" ? "numeric" : undefined}
        className="min-h-12 w-full min-w-0 scroll-mt-32 border border-[var(--line)] bg-transparent px-4 outline-none focus:ring-2 focus:ring-[var(--ink)] aria-invalid:border-[var(--action)]"
      />
      {(issues[name] || hints[name]) && (
        <span
          id={"help-" + name}
          role={issues[name] ? "alert" : undefined}
          className={
            issues[name]
              ? "text-sm font-semibold text-[var(--action)]"
              : "text-xs leading-5 text-[var(--muted)]"
          }
        >
          {issues[name] ?? hints[name]}
        </span>
      )}
    </div>
  );

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="grid gap-5">
      <div className="mb-3 flex items-center gap-2">
        {[1, 2].map((number) => (
          <span
            key={number}
            className={`h-1 flex-1 ${number <= step ? "bg-[var(--action)]" : "bg-[var(--line)]"}`}
          />
        ))}
      </div>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--action)]">
        {locale === "es" ? `Paso ${step} de 2` : `Step ${step} of 2`}
      </p>

      {step === 1 ? (
        <div className="grid gap-5 sm:grid-cols-2">
          {field("firstName", locale === "es" ? "Nombres" : "First name")}
          {field("lastName", locale === "es" ? "Apellidos" : "Last name")}
          {field("documentId", locale === "es" ? "Cédula" : "Document ID")}
          {field("phone", locale === "es" ? "Teléfono" : "Phone", "tel")}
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
          )}
        </div>
      ) : (
        <div className="grid gap-5">
          {field("username", locale === "es" ? "Usuario" : "Username")}
          {field(
            "password",
            locale === "es" ? "Contraseña" : "Password",
            "password",
          )}
          {field(
            "passwordConfirmation",
            locale === "es" ? "Confirmar contraseña" : "Confirm password",
            "password",
          )}
          <label className="flex gap-2 items-center text-sm cursor-pointer w-fit">
            <input
              type="checkbox"
              className="size-4"
              checked={visible}
              onChange={(event) => toggle(event.target.checked)}
            />
            {es ? "Mostrar contraseñas" : "Show passwords"}
          </label>
          <p className="text-sm leading-6 text-[var(--muted)]">
            {locale === "es"
              ? "Para entrar solo necesitas tu usuario y contraseña."
              : "Sign in with your username and password."}
          </p>
        </div>
      )}

      {error ? (
        <p
          role="alert"
          className="border-l-2 border-[var(--action)] pl-3 text-sm text-[var(--action)]"
        >
          {error}
        </p>
      ) : null}
      <div className="mt-3 flex items-center gap-3">
        {step === 2 ? (
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              toggle(false);
              setStep(1);
              setError(null);
              setIssues({});
            }}
            className="inline-flex min-h-12 items-center gap-2 border border-[var(--line)] px-5"
          >
            <ArrowLeft />
            {locale === "es" ? "Atrás" : "Back"}
          </button>
        ) : null}
        <button
          type="submit"
          disabled={!ready || submitting}
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 bg-[var(--ink)] px-5 font-bold text-[var(--canvas)] disabled:opacity-50"
        >
          {step === 1
            ? locale === "es"
              ? "Continuar"
              : "Continue"
            : submitting
              ? locale === "es"
                ? "Creando cuenta…"
                : "Creating account…"
              : locale === "es"
                ? "Crear cuenta"
                : "Create account"}
          <ArrowRight aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
