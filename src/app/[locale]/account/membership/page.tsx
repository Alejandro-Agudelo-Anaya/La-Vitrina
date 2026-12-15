import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentMember } from "@/features/auth/services/session-service";
import { getMemberMembership, getMembershipPlan } from "@/features/membership/services/membership-service";
import { formatMoney } from "@/features/catalog/domain/money";
import { isLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

export default async function MemberPlanPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const member = await getCurrentMember();
  if (!member) redirect(`/${locale}/account`);
  const [membership, plan] = await Promise.all([getMemberMembership(member.user.id), getMembershipPlan()]);
  const moneyLocale = locale === "es" ? "es-CO" : "en-US";
  return <><SiteHeader /><main className="mx-auto max-w-4xl px-5 py-14 sm:px-8"><p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--action)]">Vitrina+ / account</p><h1 className="mt-3 font-display text-5xl font-semibold">{locale === "es" ? "Tu membresía" : "Your membership"}</h1><section className="mt-10 border border-[var(--line)] p-6"><div className="flex flex-wrap justify-between gap-5"><div><p className="font-display text-2xl font-semibold">{plan?.nameEs ?? "Vitrina+"}</p><p className="mt-2 text-sm text-[var(--muted)]">{membership?.status ?? (locale === "es" ? "Sin membresía" : "No membership")}</p></div><p className="font-mono text-xl">{plan ? formatMoney(plan.priceMinor, plan.currency, moneyLocale) : "—"}</p></div><div className="mt-8 border-t border-[var(--line)] pt-5 text-sm"><p>{locale === "es" ? "Inicio" : "Starts"}: {membership?.startsAt?.toLocaleDateString(moneyLocale) ?? "—"}</p><p className="mt-2">{locale === "es" ? "Próxima renovación" : "Next renewal"}: {membership?.renewsAt?.toLocaleDateString(moneyLocale) ?? "—"}</p></div><Link href={`/${locale}/membership`} className="mt-7 inline-flex min-h-12 items-center bg-[var(--signal)] px-5 font-bold text-black">{membership ? (locale === "es" ? "Ver beneficios" : "View benefits") : (locale === "es" ? "Unirme" : "Join")}</Link></section></main><SiteFooter locale={locale} /></>;
}
