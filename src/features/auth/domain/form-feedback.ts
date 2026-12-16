import type { ZodError } from "zod";
import type { Locale } from "@/features/catalog/domain/product";

const messages = {
  firstName: [
    "Escribe tus nombres (entre 2 y 80 caracteres).",
    "Enter your first name (2–80 characters).",
  ],
  lastName: [
    "Escribe tus apellidos (entre 2 y 100 caracteres).",
    "Enter your last name (2–100 characters).",
  ],
  documentId: [
    "Usa de 6 a 12 dígitos, sin puntos ni espacios.",
    "Use 6–12 digits, without periods or spaces.",
  ],
  phone: [
    "Escribe de 8 a 15 dígitos. Por ejemplo, 300 123 4567.",
    "Enter 8–15 digits, for example 300 123 4567.",
  ],
  lineOne: [
    "Escribe la dirección completa, entre 5 y 200 caracteres.",
    "Enter the full address (5–200 characters).",
  ],
  city: [
    "Escribe una ciudad de 2 a 100 caracteres.",
    "Enter a city (2–100 characters).",
  ],
  stateRegion: [
    "Escribe el departamento o región (2 a 100 caracteres).",
    "Enter a state or region (2–100 characters).",
  ],
  postalCode: [
    "Usa hasta 20 caracteres para el código postal.",
    "Use up to 20 characters for the postal code.",
  ],
  email: [
    "Escribe un correo válido, por ejemplo ana@example.com.",
    "Enter a valid email, for example ana@example.com.",
  ],
  username: [
    "Usa de 3 a 30 letras sin tildes o números. Puedes separarlos con un punto, guion o guion bajo.",
    "Use 3–30 letters or digits. You can separate them with a dot, dash or underscore.",
  ],
  password: [
    "Usa entre 10 y 128 caracteres para tu contraseña.",
    "Use 10–128 characters for your password.",
  ],
  passwordConfirmation: [
    "Vuelve a escribir la misma contraseña.",
    "Enter the same password again.",
  ],
} as const;
export type FieldName = keyof typeof messages;
export type FieldErrors = Partial<Record<FieldName, string>>;

export function fieldErrors(error: ZodError, locale: Locale): FieldErrors {
  const errors: FieldErrors = {};
  const es = locale === "es";
  for (const issue of error.issues) {
    const name = issue.path.at(-1);
    if (typeof name !== "string" || !Object.hasOwn(messages, name)) continue;
    const field = name as FieldName;
    if (field === "username" && issue.code === "custom")
      errors.username = es
        ? "Ese nombre de usuario está reservado. Elige otro."
        : "This username is reserved. Choose another one.";
    else if (field === "passwordConfirmation" && issue.code === "custom")
      errors.passwordConfirmation = es
        ? "Las contraseñas no coinciden. Escríbelas de nuevo."
        : "Passwords do not match. Please try again.";
    else errors[field] ??= messages[field][es ? 0 : 1];
  }
  return errors;
}

export function focusField(form: HTMLFormElement, name: string) {
  const element = form.elements.namedItem(name);
  if (element instanceof HTMLInputElement) element.focus();
}
