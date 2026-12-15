import Link from "next/link";
import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StudyHub } from "@/features/learning/components/study-hub";
import { isLocale } from "@/i18n/routing";

export default async function ExplanationPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <><SiteHeader /><main><section className="bg-[var(--ink)] px-5 py-16 text-[var(--canvas)] sm:px-8 lg:px-12"><div className="mx-auto max-w-[1500px]"><p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--signal)]">Vitrina / field guide</p><h1 className="mt-4 max-w-5xl font-display text-5xl font-semibold leading-[0.92] sm:text-8xl">{locale === "es" ? "Entiende el pago. Sigue el sistema." : "Understand the payment. Follow the system."}</h1><p className="mt-6 max-w-2xl text-lg text-white/65">{locale === "es" ? "Guía visual y buscable de arquitectura, pagos, autenticación, tracking, membresía y los casos del taller." : "Visual, searchable guide to architecture, payments, auth, tracking, membership, and assessment cases."}</p><div className="mt-8 flex gap-3"><Link href={`/${locale}/diagram`} className="inline-flex min-h-11 items-center bg-[var(--signal)] px-4 font-bold text-black">{locale === "es" ? "Ver diagramas" : "View diagrams"}</Link><Link href={`/${locale}/payment-lab`} className="inline-flex min-h-11 items-center border border-white/25 px-4 font-bold">{locale === "es" ? "Abrir laboratorio" : "Open lab"}</Link></div></div></section><section className="mx-auto max-w-[1500px] px-5 py-14 sm:px-8 lg:px-12"><StudyHub locale={locale} /></section></main><SiteFooter locale={locale} /></>;
}
