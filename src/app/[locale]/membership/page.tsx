import { Check, CrownSimple } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentMember } from "@/features/auth/services/session-service";
import { formatMoney } from "@/features/catalog/domain/money";
import { JoinMembershipButton } from "@/features/membership/components/join-membership-button";
import { hasMembershipAccess } from "@/features/membership/domain/entitlement";
import { getMemberMembership, getMembershipPlan } from "@/features/membership/services/membership-service";
import { isLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

export default async function MembershipPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [member, plan] = await Promise.all([getCurrentMember(), getMembershipPlan()]);
  const membership = member ? await getMemberMembership(member.user.id) : null;
  const active = hasMembershipAccess(membership);
  const moneyLocale = locale === "es" ? "es-CO" : "en-US";

  return <><SiteHeader /><main>
    <section className="relative isolate min-h-[560px] overflow-hidden bg-[#0c0e0f] text-white"><Image src="/products/summit-poles.webp" alt="" fill priority sizes="100vw" className="object-cover opacity-65" /><div className="absolute inset-0 bg-gradient-to-r from-black via-black/72 to-transparent" /><div className="relative mx-auto flex min-h-[560px] max-w-[1600px] items-end px-5 py-14 sm:px-8 lg:px-12"><div className="max-w-3xl"><p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--signal)]">Vitrina+ / membership</p><h1 className="mt-5 font-display text-6xl font-semibold leading-[0.9] sm:text-8xl">{locale === "es" ? "Adelante de la próxima salida." : "Ahead of the next drop."}</h1><p className="mt-5 max-w-xl text-lg text-white/70">{locale === "es" ? "Productos exclusivos, acceso anticipado y precio de miembro." : "Exclusive products, early access, and member pricing."}</p></div></div></section>
    <section className="mx-auto grid max-w-[1400px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_420px] lg:px-12"><div><CrownSimple size={36} /><h2 className="mt-4 font-display text-4xl font-semibold">{locale === "es" ? "Una membresía. Más acceso." : "One membership. More access."}</h2><div className="mt-8 grid gap-5 sm:grid-cols-2">{(locale === "es" ? ["Acceso anticipado a lanzamientos", "Compra de piezas exclusivas", "Precio preferencial", "Historial de facturación"] : ["Early drop access", "Exclusive-piece purchasing", "Member pricing", "Billing history"]).map((benefit) => <p key={benefit} className="flex items-center gap-3 border-t border-[var(--line)] pt-4 text-sm"><Check weight="bold" />{benefit}</p>)}</div></div><aside className="border border-[var(--line)] bg-[var(--surface)] p-7"><p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">{active ? (locale === "es" ? "Activa" : "Active") : "Vitrina+"}</p><p className="mt-4 font-mono text-3xl font-semibold">{plan ? formatMoney(plan.priceMinor, plan.currency, moneyLocale) : "—"}<span className="text-sm font-normal text-[var(--muted)]">/{locale === "es" ? "mes" : "month"}</span></p><p className="mt-4 text-sm leading-6 text-[var(--muted)]">{active ? (locale === "es" ? `Tu próxima renovación es ${membership?.renewsAt ? new Intl.DateTimeFormat("es-CO", { dateStyle: "long" }).format(membership.renewsAt) : "pendiente"}.` : `Your next renewal is ${membership?.renewsAt ? new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(membership.renewsAt) : "pending"}.`) : (locale === "es" ? "Pago mensual mediante un flujo seguro alojado por Placetopay y tokenización consentida." : "Monthly payment through hosted Placetopay flow with consented tokenization.")}</p><div className="mt-7"><JoinMembershipButton locale={locale} authenticated={Boolean(member)} /></div></aside></section>
  </main><SiteFooter locale={locale} /></>;
}
