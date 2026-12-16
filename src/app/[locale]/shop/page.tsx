import { getCurrentMember } from "@/features/auth/services/session-service";
import { memberHasPremiumAccess } from "@/features/membership/services/membership-service";
import { MembershipSync } from "@/features/membership/components/join-membership-button";
import { MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ProductCard } from "@/features/catalog/components/product-card";
import { catalogService } from "@/features/catalog/services/catalog-service";
import { isLocale } from "@/i18n/routing";

interface ShopPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; search?: string | string[] }>;
}

export default async function ShopPage({
  params,
  searchParams,
}: ShopPageProps) {
  const { locale } = await params;
  const filters = await searchParams;
  if (!isLocale(locale)) notFound();
  const member = await getCurrentMember();
  const active = member ? await memberHasPremiumAccess(member.user.id) : false;

  const search = (
    Array.isArray(filters.search) ? filters.search[0] : filters.search
  )
    ?.trim()
    .slice(0, 120);
  const exclusive = filters.category === "plus";
  const category = [
    "running",
    "training",
    "cycling",
    "football",
    "outdoor",
    "recovery",
  ].includes(filters.category ?? "")
    ? (filters.category as Awaited<
        ReturnType<typeof catalogService.listProducts>
      >[number]["category"])
    : undefined;
  const catalog = await catalogService.listProducts({
    category,
    search,
    locale,
  });

  const products = exclusive
    ? catalog.filter((product) => product.premiumOnly)
    : catalog;
  return (
    <>
      <SiteHeader />
      {member && <MembershipSync />}
      <main className="px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
        <section className="mx-auto max-w-[1600px]">
          <div className="grid gap-6 border-t border-[var(--line)] pt-5 lg:grid-cols-[1fr_1fr]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--action)]">
                Vitrina / shop
              </p>
              <h1 className="mt-4 max-w-3xl font-display text-5xl font-semibold leading-[0.95] sm:text-7xl">
                {locale === "es"
                  ? "El equipo de tu próxima versión."
                  : "Gear for your next version."}
              </h1>
            </div>
            <form
              action={`/${locale}/shop`}
              className="self-end lg:justify-self-end"
            >
              <label htmlFor="catalog-search" className="sr-only">
                {locale === "es" ? "Buscar productos" : "Search products"}
              </label>
              <div className="flex w-full min-w-0 border-b border-[var(--ink)] lg:w-96">
                <input
                  id="catalog-search"
                  name="search"
                  defaultValue={search}
                  maxLength={120}
                  type="search"
                  placeholder={
                    locale === "es"
                      ? "Buscar por producto o disciplina"
                      : "Search by product or sport"
                  }
                  className="scroll-mt-28 min-w-0 flex-1 bg-transparent py-3 outline-none placeholder:text-[var(--muted)]"
                />
                {category || exclusive ? (
                  <input
                    type="hidden"
                    name="category"
                    value={exclusive ? "plus" : category}
                  />
                ) : null}
                <button
                  type="submit"
                  className="grid size-12 place-items-center"
                  aria-label={locale === "es" ? "Buscar" : "Search"}
                >
                  <MagnifyingGlass size={22} />
                </button>
              </div>
            </form>
          </div>

          <nav
            className="mt-10 flex gap-2 overflow-x-auto pb-2"
            aria-label="Categories"
          >
            {[
              undefined,
              "plus",
              "running",
              "training",
              "cycling",
              "football",
              "outdoor",
              "recovery",
            ].map((value) => (
              <a
                key={value ?? "all"}
                href={
                  value
                    ? `/${locale}/shop?category=${value}`
                    : `/${locale}/shop`
                }
                className={`shrink-0 border px-4 py-2 text-xs font-bold uppercase tracking-[0.1em] ${(exclusive ? "plus" : category) === value ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]" : "border-[var(--line)]"}`}
              >
                {value === "plus"
                  ? "Vitrina+"
                  : (value ?? (locale === "es" ? "Todo" : "All"))}
              </a>
            ))}
          </nav>

          {products.length > 0 ? (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <ProductCard
                  active={active}
                  key={product.id}
                  product={product}
                  locale={locale}
                />
              ))}
            </div>
          ) : (
            <div className="mt-16 border-y border-[var(--line)] py-16 text-center">
              <h2 className="font-display text-3xl font-semibold">
                {locale === "es" ? "Sin resultados" : "No results"}
              </h2>
              <p className="mt-3 text-[var(--muted)]">
                {locale === "es"
                  ? "Prueba otra disciplina o término de búsqueda."
                  : "Try another sport or search term."}
              </p>
              <a
                href={"/" + locale + "/shop"}
                className="mt-5 inline-flex min-h-12 items-center px-5 bg-[var(--signal)] text-black font-semibold"
              >
                {locale === "es"
                  ? "Ver todos los productos"
                  : "Browse all products"}
              </a>
            </div>
          )}
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
