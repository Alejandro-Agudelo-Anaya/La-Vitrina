export const locales = ["es", "en"] as const;
export const defaultLocale = "es";

export type AppLocale = (typeof locales)[number];

export function isLocale(value: string): value is AppLocale {
  return locales.includes(value as AppLocale);
}
