import { CheckCircle, Clock, XCircle } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { reconcileGuestOrder } from "@/features/checkout/services/payment-reconciliation-service";
import { isLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

export default async function CheckoutResultPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ order?: string }> }) {
  const { locale } = await params;
  const { order } = await searchParams;
  if (!isLocale(locale) || !order) notFound();
  const result = await reconcileGuestOrder(order);
  const approved = result.paymentStatus === "approved";
  const pending = result.paymentStatus === "pending";

  return (
    <>
      <SiteHeader />
      <main className="grid min-h-[70vh] place-items-center px-5 py-20 text-center">
        <section className="max-w-2xl">
          <div className={`mx-auto grid size-20 place-items-center ${approved ? "bg-green-500" : pending ? "bg-yellow-400" : "bg-red-500"} text-black`}>
            {approved ? <CheckCircle size={42} weight="fill" /> : pending ? <Clock size={42} weight="fill" /> : <XCircle size={42} weight="fill" />}
          </div>
          <p className="mt-7 font-mono text-xs uppercase tracking-[0.16em] text-[var(--muted)]">{result.reference}</p>
          <h1 className="mt-4 font-display text-5xl font-semibold sm:text-7xl">{approved ? (locale === "es" ? "Pago confirmado." : "Payment confirmed.") : pending ? (locale === "es" ? "Seguimos verificando." : "Still verifying.") : (locale === "es" ? "Pago no aprobado." : "Payment not approved.")}</h1>
          <p className="mx-auto mt-5 max-w-lg leading-7 text-[var(--muted)]">{result.message}</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href={`/${locale}/account/orders`} className="inline-flex min-h-12 items-center bg-[var(--ink)] px-5 font-bold text-[var(--canvas)]">{locale === "es" ? "Ver pedidos" : "View orders"}</Link>
            {!approved ? <Link href={`/${locale}/checkout/result?order=${order}`} className="inline-flex min-h-12 items-center border border-[var(--line)] px-5 font-bold">{locale === "es" ? "Verificar de nuevo" : "Check again"}</Link> : null}
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
