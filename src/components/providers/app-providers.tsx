"use client";

import { NextIntlClientProvider } from "next-intl";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { useEffect } from "react";

import type { AppLocale } from "@/i18n/routing";

interface AppProvidersProps {
  children: ReactNode;
  locale: AppLocale;
  messages: Record<string, unknown>;
}

export function AppProviders({ children, locale, messages }: AppProvidersProps) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="America/Bogota">
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        {children}
      </ThemeProvider>
    </NextIntlClientProvider>
  );
}
