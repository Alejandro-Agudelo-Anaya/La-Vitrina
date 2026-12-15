"use client";

import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";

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
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function update(name: keyof typeof initialValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        firstName: values.firstName,
        lastName: values.lastName,
        documentId: values.documentId,
        phone: values.phone,
        address: {
          lineOne: values.lineOne,
          city: values.city,
          stateRegion: values.stateRegion,
          postalCode: values.postalCode,
          country: "CO",
        },
        username: values.username,
        password: values.password,
        passwordConfirmation: values.passwordConfirmation,
      }),
    });
    const result = await response.json();
    setSubmitting(false);
    if (!response.ok) {
      setError(String(result.error ?? "Registration failed"));
      return;
    }
    router.push(`/${locale}/account`);
    router.refresh();
  }

  const field = (name: keyof typeof initialValues, label: string, type = "text") => (
    <label className="grid gap-2 text-sm font-semibold">
      {label}
      <input
        name={name}
        type={type}
        value={values[name]}
        onChange={(event) => update(name, event.target.value)}
        required
        autoComplete={name === "username" ? "username" : name.includes("password") ? "new-password" : undefined}
        className="min-h-12 border border-[var(--line)] bg-transparent px-4 outline-none focus:border-[var(--ink)]"
      />
    </label>
  );

  return (
    <form onSubmit={step === 1 ? (event) => { event.preventDefault(); setStep(2); } : submit} className="grid gap-5">
      <div className="mb-3 flex items-center gap-2">
        {[1, 2].map((number) => <span key={number} className={`h-1 flex-1 ${number <= step ? "bg-[var(--action)]" : "bg-[var(--line)]"}`} />)}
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
          <div className="sm:col-span-2">{field("lineOne", locale === "es" ? "Dirección" : "Address")}</div>
          {field("city", locale === "es" ? "Ciudad" : "City")}
          {field("stateRegion", locale === "es" ? "Departamento" : "State / region")}
          {field("postalCode", locale === "es" ? "Código postal (opcional)" : "Postal code (optional)")}
        </div>
      ) : (
        <div className="grid gap-5">
          {field("username", locale === "es" ? "Usuario" : "Username")}
          {field("password", locale === "es" ? "Contraseña" : "Password", "password")}
          {field("passwordConfirmation", locale === "es" ? "Confirmar contraseña" : "Confirm password", "password")}
          <p className="text-sm leading-6 text-[var(--muted)]">
            {locale === "es" ? "No solicitamos correo. El usuario y la sesión quedan guardados de forma segura en Amplify." : "We do not ask for email. Your username and session are stored securely in Amplify."}
          </p>
        </div>
      )}

      {error ? <p role="alert" className="border-l-2 border-red-500 pl-3 text-sm text-red-600">{error}</p> : null}
      <div className="mt-3 flex items-center gap-3">
        {step === 2 ? <button type="button" onClick={() => setStep(1)} className="inline-flex min-h-12 items-center gap-2 border border-[var(--line)] px-5"><ArrowLeft />{locale === "es" ? "Atrás" : "Back"}</button> : null}
        <button type="submit" disabled={submitting} className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 bg-[var(--ink)] px-5 font-bold text-[var(--canvas)] disabled:opacity-50">
          {step === 1 ? (locale === "es" ? "Continuar" : "Continue") : submitting ? (locale === "es" ? "Creando cuenta…" : "Creating account…") : (locale === "es" ? "Crear cuenta" : "Create account")}
          <ArrowRight aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
