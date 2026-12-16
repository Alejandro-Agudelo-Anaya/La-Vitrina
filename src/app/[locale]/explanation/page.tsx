import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StudyHub } from "@/features/learning/components/study-hub";
import { isLocale } from "@/i18n/routing";
export default async function ExplanationPage({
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
      <main>
        <section className="bg-[#101314] px-5 py-10 text-white sm:px-8 lg:px-12 lg:py-14">
          <div className="mx-auto max-w-[1350px]">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[var(--signal)]">
              Vitrina / {es ? "Guía de sustentación" : "Study guide"}
            </p>
            <h1 className="mt-5 font-display text-5xl font-bold leading-none sm:text-7xl">
              {es ? "Entiende el pago." : "Understand the payment."}
            </h1>
            <p className="mt-4 max-w-2xl leading-7 text-white/80">
              {es
                ? "Sigue una compra desde el carrito hasta la entrega. Busca un campo del JSON, compara los resultados del sandbox o ensaya los casos de soporte."
                : "Follow an order from cart to delivery. Search JSON fields, compare sandbox outcomes or rehearse support cases."}
            </p>
            <div className="mt-7 flex flex-wrap gap-3 text-sm font-bold">
              <Link
                href={`/${locale}/flow-diagram`}
                className="inline-flex min-h-12 items-center bg-[var(--signal)] px-4 text-black"
              >
                {es ? "Ver diagramas" : "Flow diagrams"} ↗
              </Link>
              <Link
                href={`/${locale}/payment-lab`}
                className="inline-flex min-h-12 items-center border border-white/40 px-4"
              >
                {es ? "Abrir laboratorio" : "Open lab"} ↗
              </Link>
              <a
                href="#evidence"
                className="inline-flex min-h-12 items-center px-3 underline"
              >
                {es ? "Evidencias" : "Evidence"} ↓
              </a>
            </div>
          </div>
        </section>
        <section
          id="guide"
          className="mx-auto max-w-[1446px] scroll-mt-20 px-5 pb-12 pt-4 sm:px-8 lg:px-12 lg:pt-12"
        >
          <StudyHub locale={locale} />
        </section>
        <section className="mx-auto max-w-[1350px] border-t border-[var(--line)] px-5 py-10">
          <h2 className="font-display text-2xl font-bold">
            {es ? "Fuentes y código" : "Sources and code"}
          </h2>
          <div className="mt-4 flex flex-wrap gap-6">
            {[
              ["WebCheckout", "checkout/create-session"],
              ["API Gateway", "gateway/transaction-flow"],
              ["Webhook Checkout", "checkout/notification"],
              ["Webhook Gateway", "gateway/notification"],
              ["Auth", "checkout/authentication"],
            ].map(([label, path]) => (
              <a
                key={label}
                className="underline"
                href={"https://docs.placetopay.dev/" + path}
              >
                {label} ↗
              </a>
            ))}
            <a
              className="underline"
              href="https://github.com/Alejandro-Agudelo-Anaya/La-Vitrina"
            >
              GitHub ↗
            </a>
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
