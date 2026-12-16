import {
  ArrowUpRight,
  LockKey,
  LockKeyOpen,
} from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";

import { formatMoney } from "@/features/catalog/domain/money";
import type { Locale, Product } from "@/features/catalog/domain/product";

interface ProductCardProps {
  product: Product;
  active?: boolean;
  locale: Locale;
}

export function ProductCard({
  product,
  locale,
  active = false,
}: ProductCardProps) {
  const name = product.name[locale];
  const availableStock = product.variants.reduce(
    (total, variant) => total + variant.stock,
    0,
  );
  const isPremium = product.premiumOnly;
  const href = `/${locale}/shop/${product.slug}`;
  const localeForMoney = locale === "es" ? "es-CO" : "en-US";
  const Badge = active ? LockKeyOpen : LockKey;
  const actionLabel =
    isPremium && !active
      ? locale === "es"
        ? `Desbloquear ${name}`
        : `Unlock ${name}`
      : locale === "es"
        ? `Ver ${name}`
        : `View ${name}`;

  return (
    <article className="group relative grid h-full grid-rows-[auto_1fr] bg-[var(--surface)] text-[var(--ink)]">
      <div className="relative aspect-[4/5] overflow-hidden bg-[#e9e6dd]">
        <Image
          src={product.media[0]?.src ?? "/brand/vitrina-mark.png"}
          alt={product.media[0]?.alt ?? name}
          fill
          sizes="(max-width: 640px) 85vw, (max-width: 1024px) 44vw, 25vw"
          className="object-cover transition duration-700 ease-out group-hover:scale-[1.035]"
        />
        {isPremium ? (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 bg-[var(--signal)] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#111315]">
            <Badge size={13} weight="fill" aria-hidden="true" />
            Vitrina+
          </span>
        ) : null}
        <span className="absolute bottom-3 left-3 bg-black/80 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-sm">
          {availableStock > 0
            ? locale === "es"
              ? `${availableStock} disponibles`
              : `${availableStock} available`
            : locale === "es"
              ? "Agotado"
              : "Sold out"}
        </span>
      </div>

      <div className="grid min-h-48 grid-rows-[auto_auto_1fr_auto] gap-2 p-4 sm:p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
          {product.category}
        </p>
        <h3 className="font-display text-2xl font-semibold leading-none">
          {name}
        </h3>
        <p className="line-clamp-2 pt-1 text-sm leading-6 text-[var(--muted)]">
          {product.description[locale]}
        </p>
        <div className="flex items-end justify-between gap-4 border-t border-[var(--line)] pt-4">
          <p className="grid font-mono text-sm font-semibold">
            <span>
              {formatMoney(
                active || isPremium
                  ? (product.memberPriceMinor ?? product.priceMinor)
                  : product.priceMinor,
                product.currency,
                localeForMoney,
              )}
            </span>
            <span className="text-[10px] font-medium text-[var(--muted)]">
              {product.currency}
              {active || isPremium ? " · Vitrina+" : ""}
            </span>
          </p>
          <Link
            href={href}
            aria-label={actionLabel}
            className="inline-grid size-11 place-items-center bg-[var(--ink)] text-[var(--canvas)] after:absolute after:inset-0 transition group-hover:bg-[var(--signal)] group-hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--action)]"
          >
            <ArrowUpRight size={20} weight="bold" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
