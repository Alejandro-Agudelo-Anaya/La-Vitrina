import { MembershipSync } from "@/features/membership/components/join-membership-button";
import {
  ArrowLeft,
  CheckCircle,
  ShieldCheck,
  Truck,
} from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentMember } from "@/features/auth/services/session-service";
import { AddToCart } from "@/features/cart/components/add-to-cart";
import { formatMoney } from "@/features/catalog/domain/money";
import { catalogService } from "@/features/catalog/services/catalog-service";
import { memberHasPremiumAccess } from "@/features/membership/services/membership-service";
import { isLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const product = await catalogService.getProductBySlug(slug);
  if (!product) notFound();
  const member = await getCurrentMember();
  const premiumAccess = member
    ? await memberHasPremiumAccess(member.user.id)
    : false;

  const moneyLocale = locale === "es" ? "es-CO" : "en-US";
  const availableStock = product.variants.reduce(
    (total, variant) => total + variant.stock,
    0,
  );

  return (
    <>
      <SiteHeader />
      {member && <MembershipSync />}
      <main className="mx-auto max-w-[1600px] px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
        <Link
          href={`/${locale}/shop`}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--muted)] hover:text-[var(--ink)]"
        >
          <ArrowLeft aria-hidden="true" />
          {locale === "es" ? "Volver a la tienda" : "Back to shop"}
        </Link>
        <div className="mt-7 grid gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="grid gap-2 bg-[var(--surface-raised)] p-2 sm:grid-cols-2">
            <div className="relative aspect-[4/5] overflow-hidden sm:col-span-2">
              <Image
                src={product.media[0]?.src ?? "/brand/vitrina-mark.png"}
                alt={product.media[0]?.alt ?? product.name[locale]}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover"
              />
            </div>
          </section>

          <section className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--action)]">
              {product.category} /{" "}
              {locale === "es" ? "colección actual" : "current collection"}
            </p>
            <h1 className="mt-3 font-display text-5xl font-semibold leading-[0.94] sm:text-6xl">
              {product.name[locale]}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-[var(--muted)]">
              {product.description[locale]}
            </p>
            <div className="mt-7 flex items-end justify-between border-y border-[var(--line)] py-5">
              <div>
                <p className="font-mono text-2xl font-semibold">
                  {formatMoney(
                    catalogService.getPrice(
                      product,
                      premiumAccess || product.premiumOnly,
                    ),
                    product.currency,
                    moneyLocale,
                  )}
                </p>
                {product.memberPriceMinor ? (
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Vitrina+ ·{" "}
                    {premiumAccess || product.premiumOnly ? (
                      <s>
                        {formatMoney(
                          product.priceMinor,
                          product.currency,
                          moneyLocale,
                        )}
                      </s>
                    ) : (
                      formatMoney(
                        product.memberPriceMinor,
                        product.currency,
                        moneyLocale,
                      )
                    )}
                  </p>
                ) : null}
              </div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em]">
                {availableStock} {locale === "es" ? "disponibles" : "available"}
              </p>
            </div>

            {product.premiumOnly && !premiumAccess ? (
              <div className="mt-7 border border-[var(--signal)] bg-[var(--signal)]/10 p-5">
                <p className="font-display text-xl font-semibold">Vitrina+</p>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                  {locale === "es"
                    ? "Este producto requiere membresía activa. Podrás verlo, pero la compra queda protegida por el servidor."
                    : "This product requires active membership. You can explore it, but purchase is protected server-side."}
                </p>
                <Link
                  href={`/${locale}/membership`}
                  className="mt-4 inline-flex font-bold underline underline-offset-4"
                >
                  {locale === "es" ? "Conocer membresía" : "Explore membership"}
                </Link>
              </div>
            ) : (
              <AddToCart product={product} locale={locale} />
            )}

            <div className="mt-8 grid gap-4 border-t border-[var(--line)] pt-6 text-sm text-[var(--muted)]">
              <p className="flex items-center gap-3">
                <Truck size={20} />
                {locale === "es"
                  ? "Seguimiento de entrega y ETA en tiempo real de simulación."
                  : "Delivery tracking and simulation ETA."}
              </p>
              <p className="flex items-center gap-3">
                <ShieldCheck size={20} />
                {locale === "es"
                  ? "Pago validado y autenticado por servidor."
                  : "Server-validated and authenticated payment."}
              </p>
              <p className="flex items-center gap-3">
                <CheckCircle size={20} />
                {locale === "es"
                  ? "Stock confirmado antes de iniciar el pago."
                  : "Stock confirmed before payment starts."}
              </p>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
