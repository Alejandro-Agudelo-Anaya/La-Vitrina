import { ArrowDown, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";

import { formatMoney } from "@/features/catalog/domain/money";
import type { Locale, Product } from "@/features/catalog/domain/product";

interface HeroProductProps {
  product: Product;
  locale: Locale;
  copy: {
    eyebrow: string;
    subtitle: string;
    primaryAction: string;
    secondaryAction: string;
    priceLabel: string;
  };
}

export function HeroProduct({ product, locale, copy }: HeroProductProps) {
  const moneyLocale = locale === "es" ? "es-CO" : "en-US";

  return (
    <section className="relative isolate min-h-[620px] h-[calc(100svh-108px)] max-h-[820px] overflow-hidden bg-[#d81928] text-white">
      <Image
        src={product.media[0]?.src ?? "/products/velocity-trail.webp"}
        alt={product.media[0]?.alt ?? product.name[locale]}
        fill
        priority
        sizes="100vw"
        className="object-cover object-[58%_center] sm:object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/28 to-black/5" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/48 via-transparent to-black/10" />

      <div className="relative mx-auto flex h-full max-w-[1600px] flex-col justify-end px-5 pb-9 pt-24 sm:px-8 sm:pb-12 lg:px-12 lg:pb-16">
        <div className="max-w-3xl animate-enter-up">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[var(--signal)]">
            {copy.eyebrow}
          </p>
          <h1 className="font-display text-6xl font-semibold leading-[0.9] sm:text-7xl lg:text-8xl">
            {product.name[locale]}
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-7 text-white/82 sm:text-xl">
            {copy.subtitle}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-5">
            <Link
              href={`/${locale}/shop/${product.slug}`}
              className="inline-flex min-h-12 items-center gap-3 bg-[var(--signal)] px-5 text-sm font-bold uppercase tracking-[0.08em] text-black transition hover:bg-white"
            >
              {copy.primaryAction}
              <ArrowUpRight size={19} weight="bold" aria-hidden="true" />
            </Link>
            <Link
              href={`/${locale}/shop`}
              className="inline-flex min-h-12 items-center gap-3 border border-white/55 px-5 text-sm font-bold uppercase tracking-[0.08em] backdrop-blur-sm transition hover:border-white hover:bg-white hover:text-black"
            >
              {copy.secondaryAction}
            </Link>
            <p className="ml-auto grid text-right font-mono sm:ml-3">
              <span className="text-[10px] uppercase tracking-[0.16em] text-white/60">{copy.priceLabel}</span>
              <span className="text-lg font-semibold">{formatMoney(product.priceMinor, product.currency, moneyLocale)}</span>
            </p>
          </div>
        </div>

        <Link
          href="#new-arrivals"
          className="absolute bottom-6 right-5 inline-grid size-11 place-items-center border border-white/40 text-white transition hover:bg-white hover:text-black sm:right-8 lg:right-12"
          aria-label={copy.secondaryAction}
        >
          <ArrowDown size={20} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
