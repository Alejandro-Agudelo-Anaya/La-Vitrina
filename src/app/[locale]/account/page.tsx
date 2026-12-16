import { MembershipSync } from "@/features/membership/components/join-membership-button";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentMember } from "@/features/auth/services/session-service";
import { LoginForm } from "@/features/auth/components/login-form";
import { RegisterForm } from "@/features/auth/components/register-form";
import { isLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const member = await getCurrentMember();

  return (
    <>
      <SiteHeader />
      {member && <MembershipSync />}
      <main className="mx-auto [overflow-wrap:anywhere] min-h-[70vh] max-w-[1200px] px-5 py-14 sm:px-8 lg:px-12">
        {member ? (
          <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
            <aside className="border-t border-[var(--line)] pt-5">
              <p className="font-display text-3xl font-semibold">
                @{member.profile.username}
              </p>
              <nav className="mt-8 grid gap-1 text-sm font-semibold">
                <span className="bg-[var(--ink)] px-4 py-3 text-[var(--canvas)]">
                  {locale === "es" ? "Perfil" : "Profile"}
                </span>
                <Link
                  href={`/${locale}/account/orders`}
                  className="px-4 py-3 hover:bg-[var(--surface-raised)]"
                >
                  {locale === "es" ? "Pedidos" : "Orders"}
                </Link>
                <Link
                  href={`/${locale}/account/membership`}
                  className="px-4 py-3 hover:bg-[var(--surface-raised)]"
                >
                  Vitrina+
                </Link>
                <Link
                  href={`/${locale}/payment-lab`}
                  className="px-4 py-3 hover:bg-[var(--surface-raised)]"
                >
                  {locale === "es" ? "Laboratorio de pagos" : "Payment lab"}
                </Link>
                <form action="/api/auth/logout" method="post">
                  <input type="hidden" name="locale" value={locale} />
                  <button className="w-full px-4 py-3 text-left text-[var(--action)]">
                    {locale === "es" ? "Cerrar sesión" : "Sign out"}
                  </button>
                </form>
              </nav>
            </aside>
            <section>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--action)]">
                Vitrina / account
              </p>
              <h1 className="mt-3 font-display text-5xl font-semibold">
                {locale === "es"
                  ? `Hola, ${member.profile.firstName}`
                  : `Hi, ${member.profile.firstName}`}
              </h1>
              <div className="mt-10 grid gap-px bg-[var(--line)] sm:grid-cols-2">
                <article className="bg-[var(--canvas)] p-6">
                  <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
                    {locale === "es" ? "Identidad" : "Identity"}
                  </p>
                  <p className="mt-3 font-display text-xl font-semibold">
                    {member.profile.firstName} {member.profile.lastName}
                  </p>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {member.profile.documentId}
                  </p>
                </article>
                <article className="bg-[var(--canvas)] p-6">
                  <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
                    {locale === "es" ? "Entrega" : "Delivery"}
                  </p>
                  <p className="mt-3 text-sm">
                    {member.addresses.find((address) => address.isDefault)
                      ?.lineOne ?? "—"}
                  </p>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {member.addresses.find((address) => address.isDefault)
                      ?.city ?? ""}
                  </p>
                </article>
              </div>
            </section>
          </div>
        ) : (
          <div className="grid gap-12 lg:grid-cols-2">
            <section>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--action)]">
                {locale === "es" ? "Ya tienes cuenta" : "Already a member"}
              </p>
              <h1 className="mt-3 font-display text-4xl font-semibold">
                {locale === "es" ? "Inicia sesión" : "Sign in"}
              </h1>
              <div className="mt-8 max-w-md">
                <LoginForm locale={locale} />
              </div>
            </section>
            <section className="border-t border-[var(--line)] pt-6 lg:border-l lg:border-t-0 lg:pl-12">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--action)]">
                {locale === "es" ? "Cuenta nueva" : "New account"}
              </p>
              <h2 className="mt-3 font-display text-4xl font-semibold">
                {locale === "es" ? "Crea tu perfil" : "Create your profile"}
              </h2>
              <div className="mt-8">
                <RegisterForm locale={locale} />
              </div>
            </section>
          </div>
        )}
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
