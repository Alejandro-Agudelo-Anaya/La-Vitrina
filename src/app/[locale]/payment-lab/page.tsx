import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentMember } from "@/features/auth/services/session-service";
import { PaymentLab } from "@/features/payments/components/payment-lab";
import { isLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

export default async function PaymentLabPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const member = await getCurrentMember();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1500px] px-5 py-14 sm:px-8 lg:px-12">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--action)]">
          Vitrina / payment lab
        </p>
        <h1 className="mt-4 max-w-4xl font-display text-5xl font-semibold sm:text-7xl">
          {locale === "es"
            ? "Laboratorio de pagos."
            : "Every operation, without exposing secrets."}
        </h1>
        <p className="mt-5 max-w-2xl leading-7 text-[var(--muted)]">
          {locale === "es"
            ? "Laboratorio de sandbox para WebCheckout y API Gateway. Usa tarjetas de prueba de Placetopay. Las funciones disponibles dependen de la configuración del comercio."
            : "Sandbox lab for WebCheckout and API Gateway. It uses Placetopay-published test cards; sensitive response fields are redacted before reaching the browser."}
        </p>
        <div className="mt-10">
          <PaymentLab locale={locale} authenticated={Boolean(member)} />
        </div>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
