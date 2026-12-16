import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Flow } from "@/features/learning/components/flow";
import { isLocale } from "@/i18n/routing";
export default async function DiagramPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const es = locale === "es";
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-8">
        <Link
          href={`/${locale}/explination`}
          className="text-sm font-bold underline"
        >
          ← {es ? "Guía de sustentación" : "Study guide"}
        </Link>
        <h1 className="mt-6 font-display text-4xl font-bold sm:text-6xl">
          {es ? "Flujo de pago" : "Payment flow"}
        </h1>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <p>
            {es
              ? "Elige una integración y cambia el estado para seguir cada desenlace."
              : "Pick an integration and change the status to see each outcome."}
          </p>
          <a
            className="font-bold underline"
            href="/diagrams/vitrina-payment-flows.mmd"
            download
          >
            {es ? "Descargar Mermaid" : "Download Mermaid"} ↓
          </a>
        </div>
        <Flow locale={locale} />
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
