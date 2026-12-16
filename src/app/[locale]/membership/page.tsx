import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentMember } from "@/features/auth/services/session-service";
import { formatMoney } from "@/features/catalog/domain/money";
import { catalogService } from "@/features/catalog/services/catalog-service";
import { ProductCard } from "@/features/catalog/components/product-card";
import {
  JoinMembershipButton,
  MembershipSync,
} from "@/features/membership/components/join-membership-button";
import { hasMembershipAccess } from "@/features/membership/domain/entitlement";
import {
  billingState,
  getMemberMembership,
  getMembershipPlan,
} from "@/features/membership/services/membership-service";
import { isLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";
export default async function MembershipPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const es = locale === "es";
  const [member, plan, products] = await Promise.all([
    getCurrentMember(),
    getMembershipPlan(),
    catalogService.listProducts({ locale }),
  ]);
  const [membership, state] = member
    ? await Promise.all([
        getMemberMembership(member.user.id),
        billingState(member.user.id),
      ])
    : [null, null];
  const active = hasMembershipAccess(membership);
  const collection = products.filter((p) => p.premiumOnly).reverse();
  return (
    <>
      <SiteHeader />
      {member && <MembershipSync />}
      <main className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 lg:px-12 lg:py-12">
        <div className="grid gap-5 lg:grid-cols-[1fr_420px]">
          <section className="relative isolate flex min-h-[390px] items-end overflow-hidden bg-[#111315] p-6 text-white sm:p-10">
            <Image
              src="/products/altura.webp"
              alt="Altura Jersey"
              fill
              priority
              sizes="(min-width:1024px) 63vw, 100vw"
              className="object-cover object-[50%_32%]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-transparent" />
            <div className="relative">
              <p className="font-mono text-xs uppercase tracking-[.18em] text-[var(--signal)]">
                {es ? "Colección exclusiva" : "Exclusive collection"} / 01
              </p>
              <h1 className="mt-4 font-display text-6xl font-bold tracking-tight sm:text-8xl">
                Vitrina+
              </h1>
              <p className="mt-4 max-w-md text-lg leading-7">
                {es
                  ? "Estrena la camiseta Altura y compra toda la tienda con un 10 % de descuento."
                  : "Get the Altura jersey and save 10% across the store."}
              </p>
              <a
                className="mt-6 inline-block font-bold underline decoration-[var(--signal)] underline-offset-8"
                href="#collection"
              >
                {es ? "Ver exclusivos ↓" : "View exclusives ↓"}
              </a>
            </div>
          </section>
          <aside className="flex flex-col justify-center border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7">
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--action)]">
              {active
                ? es
                  ? "Membresía activa"
                  : "Active membership"
                : es
                  ? "Plan mensual"
                  : "Monthly plan"}
            </p>
            {plan && (
              <p className="my-5 font-mono text-3xl font-bold">
                {formatMoney(
                  plan.priceMinor,
                  plan.currency,
                  es ? "es-CO" : "en-US",
                )}{" "}
                <span className="text-sm text-[var(--muted)]">
                  COP / {es ? "mes" : "month"}
                </span>
              </p>
            )}
            {active || state?.auto ? (
              <Link
                className="inline-flex min-h-12 items-center justify-center bg-[var(--signal)] font-bold text-black"
                href={"/" + locale + "/account/membership"}
              >
                {es ? "Gestionar mi plan" : "Manage plan"}
              </Link>
            ) : member && plan ? (
              <JoinMembershipButton
                locale={locale}
                amount={plan.priceMinor}
                currency={plan.currency}
                pending={state?.pending}
                processUrl={state?.processUrl}
              />
            ) : (
              <>
                <p className="mb-6 text-sm leading-6 text-[var(--muted)]">
                  {es
                    ? "Paga un mes o activa el autopago. Puedes detener las renovaciones en tu cuenta. Solo pagos de prueba."
                    : "Pay for one month or enable autopay. Stop renewals in your account. Test payments only."}
                </p>
                <Link
                  className="flex min-h-12 items-center justify-center bg-[var(--signal)] font-bold text-black"
                  href={"/" + locale + "/account"}
                >
                  {es ? "Crear cuenta o entrar" : "Sign up or sign in"}
                </Link>
              </>
            )}
          </aside>
        </div>
        <section id="collection" className="scroll-mt-24 py-14">
          <h2 className="mb-7 font-display text-4xl font-semibold">
            {es ? "Solo para miembros" : "Members only"}
          </h2>
          <div className="grid gap-5 md:grid-cols-3">
            {collection.map((product) => (
              <ProductCard
                key={product.id}
                locale={locale}
                product={product}
                active={active}
              />
            ))}
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
