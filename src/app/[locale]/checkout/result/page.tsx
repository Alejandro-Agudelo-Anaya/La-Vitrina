import { PaymentRefresh } from "@/features/checkout/components/payment-refresh";
import { z } from "zod";
import { CheckCircle, Clock, XCircle } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { reconcileGuestOrder } from "@/features/checkout/services/payment-reconciliation-service";
import { isLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

export default async function CheckoutResultPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ order?: string }>;
}) {
  const { locale } = await params;
  const { order } = await searchParams;
  if (!isLocale(locale) || !order || !z.uuid().safeParse(order).success)
    notFound();
  const result = await reconcileGuestOrder(order).catch(() => null);
  if (!result) notFound();
  const es = locale === "es";
  const approved = result.paymentStatus === "approved";
  const pending = result.paymentStatus === "pending";

  return (
    <>
      <SiteHeader />
      {pending && !result.review && <PaymentRefresh />}
      <main className="grid min-h-[70vh] place-items-center px-5 py-20 text-center">
        <section className="max-w-2xl">
          <div
            className={`mx-auto grid size-20 place-items-center ${approved ? "bg-green-500" : pending ? "bg-yellow-400" : "bg-red-500"} text-black`}
          >
            {approved ? (
              <CheckCircle size={42} weight="fill" />
            ) : pending ? (
              <Clock size={42} weight="fill" />
            ) : (
              <XCircle size={42} weight="fill" />
            )}
          </div>
          <p className="mt-7 font-mono text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
            {result.method} · {result.providerId} <br />
            {result.reference}
          </p>
          <h1 className="mt-4 font-display text-5xl font-semibold sm:text-7xl">
            {approved
              ? locale === "es"
                ? "Pago confirmado."
                : "Payment confirmed."
              : pending
                ? locale === "es"
                  ? "Seguimos verificando."
                  : "Still verifying."
                : locale === "es"
                  ? "Pago no aprobado."
                  : "Payment not approved."}
          </h1>
          <p className="mx-auto mt-5 max-w-lg leading-7 text-[var(--muted)]">
            {result.review
              ? es
                ? "Hay un abono sin completar. Solicita revisión con tu referencia antes de volver a pagar."
                : "Partial funds received. Request a review before paying again."
              : pending
                ? es
                  ? "Guarda este enlace y consulta de nuevo. Evita iniciar otro pago mientras se confirma."
                  : "Save this link and check again before making another payment."
                : approved
                  ? es
                    ? "El pedido está en preparación."
                    : "Your order is being prepared."
                  : es
                    ? "Puedes revisar el carrito y elegir otro método."
                    : "Review your cart and try another method."}
          </p>
          {result.initial && (
            <p className="mt-6 font-mono text-sm">
              {es ? "Respuesta inicial" : "Initial response"} · {result.initial}{" "}
              → {result.paymentStatus.toUpperCase()}
            </p>
          )}
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link
              href={`/${locale}/cart#recent`}
              className="inline-flex min-h-12 items-center bg-[var(--ink)] px-5 font-bold text-[var(--canvas)]"
            >
              {locale === "es" ? "Pagos recientes" : "Recent payments"}
            </Link>
            {result.resume && (
              <a
                className="inline-flex min-h-12 items-center bg-[var(--signal)] px-5 font-bold text-black"
                href={result.resume}
              >
                {es ? "Continuar en Placetopay" : "Continue on Placetopay"}
              </a>
            )}
            {pending ? (
              <a
                href={`/${locale}/checkout/result?order=${order}`}
                className="inline-flex min-h-12 items-center border border-[var(--line)] px-5 font-bold"
              >
                {es ? "Verificar de nuevo" : "Check again"}
              </a>
            ) : (
              <Link
                className="inline-flex min-h-12 items-center border border-[var(--line)] px-5 font-bold"
                href={`/${locale}/${approved ? "shop" : "cart"}`}
              >
                {approved
                  ? es
                    ? "Seguir comprando"
                    : "Continue shopping"
                  : es
                    ? "Volver al carrito"
                    : "Return to cart"}
              </Link>
            )}
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
