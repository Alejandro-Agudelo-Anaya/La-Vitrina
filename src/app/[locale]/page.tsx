import { getCurrentMember } from "@/features/auth/services/session-service";
import { memberHasPremiumAccess } from "@/features/membership/services/membership-service";
import { MembershipSync } from "@/features/membership/components/join-membership-button";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { HeroProduct } from "@/features/catalog/components/hero-product";
import { ProductCard } from "@/features/catalog/components/product-card";
import { catalogService } from "@/features/catalog/services/catalog-service";
import { getMessages } from "@/i18n/messages";
import { isLocale } from "@/i18n/routing";

const categoryTiles = [
  { key: "running", image: "/products/velocity-trail.webp", index: "01" },
  { key: "training", image: "/products/apex-shell.webp", index: "02" },
  { key: "cycling", image: "/products/peloton-jersey.webp", index: "03" },
  { key: "football", image: "/products/field-control.webp", index: "04" },
] as const;

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const member = await getCurrentMember();
  const active = member ? await memberHasPremiumAccess(member.user.id) : false;

  const [featured, products] = await Promise.all([
    catalogService.getFeaturedProduct(),
    catalogService.listProducts({ locale, limit: 6 }),
  ]);
  const messages = getMessages(locale);
  const categoryLabels = {
    running: messages.navigation.running,
    training: messages.navigation.training,
    cycling: messages.navigation.cycling,
    football: messages.navigation.football,
  };

  return (
    <>
      <SiteHeader />
      {member && <MembershipSync />}
      <main>
        <HeroProduct
          product={
            active && featured.memberPriceMinor
              ? { ...featured, priceMinor: featured.memberPriceMinor }
              : featured
          }
          locale={locale}
          copy={messages.home}
        />

        <section
          id="new-arrivals"
          className="bg-[var(--canvas)] px-5 py-20 sm:px-8 lg:px-12 lg:py-28"
        >
          <div className="mx-auto max-w-[1600px]">
            <div className="mb-10 grid gap-5 border-t border-[var(--line)] pt-5 sm:grid-cols-[1fr_minmax(280px,480px)] sm:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--action)]">
                  Vitrina edit
                </p>
                <h2 className="mt-3 max-w-3xl font-display text-4xl font-semibold leading-[0.95] sm:text-6xl">
                  {messages.home.newArrivals}
                </h2>
              </div>
              <div className="sm:justify-self-end">
                <p className="max-w-md text-sm leading-6 text-[var(--muted)]">
                  {messages.home.newArrivalsBody}
                </p>
                <Link
                  href={`/${locale}/shop`}
                  className="mt-5 inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.1em] underline decoration-[var(--action)] decoration-2 underline-offset-8"
                >
                  {messages.home.shopAll}
                  <ArrowRight weight="bold" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <ProductCard
                  active={active}
                  key={product.id}
                  product={product}
                  locale={locale}
                />
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#111315] px-5 py-20 text-white sm:px-8 lg:px-12 lg:py-28">
          <div className="mx-auto max-w-[1600px]">
            <div className="grid gap-5 border-t border-white/15 pt-5 lg:grid-cols-[1fr_1fr]">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--signal)]">
                  {messages.home.categoryEyebrow}
                </p>
                <h2 className="mt-4 max-w-2xl font-display text-4xl font-semibold leading-[0.95] sm:text-6xl">
                  {messages.home.categoryTitle}
                </h2>
              </div>
              <p className="max-w-lg self-end text-base leading-7 text-white/60">
                {messages.home.categoryBody}
              </p>
            </div>
            <div className="mt-12 grid gap-px bg-white/20 sm:grid-cols-2 lg:grid-cols-4">
              {categoryTiles.map((category) => (
                <Link
                  key={category.key}
                  href={`/${locale}/shop?category=${category.key}`}
                  className="group relative aspect-[4/5] overflow-hidden bg-black"
                >
                  <Image
                    src={category.image}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 100vw, 25vw"
                    className="object-cover opacity-70 transition duration-700 group-hover:scale-105 group-hover:opacity-95"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/5 to-transparent" />
                  <span className="absolute left-4 top-4 font-mono text-xs text-white/70">
                    {category.index}
                  </span>
                  <span className="absolute bottom-5 left-5 right-5 flex items-end justify-between font-display text-3xl font-semibold">
                    {categoryLabels[category.key]}
                    <ArrowRight size={25} aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="relative isolate min-h-[680px] overflow-hidden bg-[#15181a] text-white">
          <Image
            src="/products/summit-poles.webp"
            alt=""
            fill
            sizes="100vw"
            className="object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/66 to-transparent" />
          <div className="relative mx-auto flex min-h-[680px] max-w-[1600px] items-end px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--signal)]">
                {messages.home.membershipEyebrow}
              </p>
              <h2 className="mt-5 font-display text-5xl font-semibold leading-[0.92] sm:text-7xl">
                {messages.home.membershipTitle}
              </h2>
              <p className="mt-6 max-w-xl text-base leading-7 text-white/72 sm:text-lg">
                {messages.home.membershipBody}
              </p>
              <Link
                href={`/${locale}/membership`}
                className="mt-8 inline-flex min-h-12 items-center gap-3 bg-[var(--signal)] px-5 text-sm font-bold uppercase tracking-[0.08em] text-black hover:bg-white"
              >
                {messages.home.membershipAction}
                <ArrowRight weight="bold" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section className="grid bg-[var(--signal)] text-black lg:grid-cols-[1fr_1.15fr]">
          <div className="flex flex-col justify-between border-b border-black/20 p-6 sm:p-10 lg:border-b-0 lg:border-r lg:p-14">
            <span className="font-mono text-xs font-semibold">V / 01</span>
            <p className="mt-16 max-w-md font-display text-4xl font-semibold leading-tight sm:text-5xl">
              {messages.home.exploreTitle}
            </p>
          </div>
          <div className="flex flex-col justify-end p-6 sm:p-10 lg:p-14">
            <p className="max-w-xl text-lg leading-8">
              {messages.home.exploreBody}
            </p>
            <Link
              href={`/${locale}/explanation`}
              className="mt-8 inline-flex items-center gap-3 font-bold uppercase tracking-[0.1em]"
            >
              {messages.navigation.explanation}
              <ArrowRight weight="bold" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
