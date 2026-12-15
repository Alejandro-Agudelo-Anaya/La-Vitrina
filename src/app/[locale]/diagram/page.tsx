import { DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { isLocale } from "@/i18n/routing";

const checkoutSteps = [
  ["1", "User", "Starts order"],
  ["2", "Merchant", "Validates cart and stock"],
  ["3", "Merchant → Placetopay", "Creates session"],
  ["4", "Placetopay", "Returns requestId + processUrl"],
  ["5", "User", "Pays in hosted checkout"],
  ["6", "Placetopay → Merchant", "Notification + return"],
  ["7", "Merchant", "Queries, reconciles, fulfills"],
] as const;

const gatewaySteps = [
  ["1", "Merchant", "Captures secure test instrument"],
  ["2", "Gateway", "information / conditional requirements"],
  ["3", "User", "Chooses credit, bank, OTP, AVS if required"],
  ["4", "Gateway", "process → internalReference"],
  ["5", "Merchant", "query pending or search after timeout"],
  ["6", "Merchant", "transaction action / evidence"],
] as const;

export default async function DiagramPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <><SiteHeader /><main className="mx-auto max-w-[1500px] px-5 py-14 sm:px-8 lg:px-12"><div className="flex flex-wrap items-end justify-between gap-6"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--action)]">Vitrina / flows</p><h1 className="mt-3 max-w-4xl font-display text-5xl font-semibold sm:text-7xl">{locale === "es" ? "Pago explicado como sistema." : "Payment explained as a system."}</h1></div><a href="/diagrams/vitrina-payment-flows.mmd" download className="inline-flex min-h-12 items-center gap-3 bg-[var(--ink)] px-5 font-bold text-[var(--canvas)]"><DownloadSimple />{locale === "es" ? "Descargar Mermaid" : "Download Mermaid"}</a></div>{[["WebCheckout", checkoutSteps], ["API Gateway", gatewaySteps]].map(([title, steps]) => <section key={String(title)} className="mt-16 border-t border-[var(--line)] pt-5"><h2 className="font-display text-3xl font-semibold">{String(title)}</h2><div className="mt-8 grid gap-px bg-[var(--line)] sm:grid-cols-2 lg:grid-cols-3">{(steps as readonly (readonly string[])[]).map(([number, actor, label]) => <article key={`${title}-${number}`} className="relative min-h-52 bg-[var(--canvas)] p-5"><span className="font-mono text-xs text-[var(--action)]">{number}</span><p className="mt-8 text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">{actor}</p><p className="mt-3 font-display text-xl font-semibold">{label}</p><span className="absolute bottom-5 right-5 size-3 bg-[var(--signal)]" /></article>)}</div></section>)}</main><SiteFooter locale={locale} /></>;
}
