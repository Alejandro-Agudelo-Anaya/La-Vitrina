import { z } from "zod";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentMember } from "@/features/auth/services/session-service";
import { reconcileMembershipOrder } from "@/features/membership/services/membership-service";
import { isLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

export default async function MembershipResultPage({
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
  const member = await getCurrentMember();
  if (!member) redirect(`/${locale}/account`);
  const result = await reconcileMembershipOrder(member.user.id, order).catch(
    () => ({ status: "pending" }),
  );
  return (
    <>
      <SiteHeader />
      <main className="grid min-h-[70vh] place-items-center px-5 py-20 text-center">
        <section className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--action)]">
            Vitrina+
          </p>
          <h1 className="mt-4 font-display text-5xl font-semibold sm:text-7xl">
            {result.status === "approved"
              ? locale === "es"
                ? "Pago de membresía aprobado."
                : "Membership payment approved."
              : result.status === "pending"
                ? locale === "es"
                  ? "Verificando membresía."
                  : "Verifying membership."
                : locale === "es"
                  ? "Pago no aprobado."
                  : "Payment not approved."}
          </h1>
          <Link
            href={`/${locale}/account/membership`}
            className="mt-9 inline-flex min-h-12 items-center bg-[var(--signal)] px-5 font-bold text-black"
          >
            {locale === "es" ? "Ver mi plan" : "View my plan"}
          </Link>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
