import english from "@/messages/en.json";
import spanish from "@/messages/es.json";

import type { AppLocale } from "@/i18n/routing";

export const messagesByLocale = {
  es: spanish,
  en: english,
} as const;

export function getMessages(locale: AppLocale) {
  return messagesByLocale[locale];
}
