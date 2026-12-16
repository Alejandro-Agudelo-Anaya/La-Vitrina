import { MembershipSync } from "@/features/membership/components/join-membership-button";
import { Package, Wallet } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { formatMoney } from "@/features/catalog/domain/money";
import { getCurrentMember } from "@/features/auth/services/session-service";
import { TimeMachine } from "@/features/orders/components/time-machine";
import {
  getMemberWallet,
  listMemberOrders,
} from "@/features/orders/services/order-service";
import { syncSimulationClock } from "@/features/orders/services/simulation-service";
import { isLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

export default async function OrdersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const member = await getCurrentMember();
  if (!member) redirect(`/${locale}/account`);
  const clock = await syncSimulationClock(member.user.id);
  const [orderList, wallet] = await Promise.all([
    listMemberOrders(member.user.id),
    getMemberWallet(member.user.id),
  ]);
  const moneyLocale = locale === "es" ? "es-CO" : "en-US";

  return (
    <>
      <SiteHeader />
      <MembershipSync />
      <main className="mx-auto max-w-[1400px] px-5 py-12 sm:px-8 lg:px-12">
        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          <section>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--action)]">
              Vitrina / orders
            </p>
            <h1 className="mt-3 font-display text-5xl font-semibold">
              {locale === "es" ? "Tus pedidos" : "Your orders"}
            </h1>
            {orderList.length === 0 ? (
              <div className="mt-10 border-y border-[var(--line)] py-14">
                <Package size={36} />
                <p className="mt-4 font-display text-2xl font-semibold">
                  {locale === "es" ? "Aún no hay pedidos." : "No orders yet."}
                </p>
                <Link
                  href={`/${locale}/shop`}
                  className="mt-5 inline-flex font-bold underline underline-offset-4"
                >
                  {locale === "es" ? "Explorar tienda" : "Explore shop"}
                </Link>
              </div>
            ) : null}
            <div className="mt-9 grid gap-5">
              {orderList.map((order) => (
                <article
                  key={order.id}
                  className="border border-[var(--line)] p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--line)] pb-5">
                    <div>
                      <p className="font-mono text-xs text-[var(--muted)]">
                        {order.reference}
                      </p>
                      <p className="mt-2 font-display text-xl font-semibold">
                        {formatMoney(
                          order.totalMinor,
                          order.currency,
                          moneyLocale,
                        )}
                      </p>
                    </div>
                    <span className="bg-[var(--surface-raised)] px-3 py-2 text-xs font-bold uppercase tracking-[0.1em]">
                      {order.deliveryStatus ??
                        order.paymentStatus ??
                        order.status}
                    </span>
                  </div>
                  {order.reference.startsWith("MEM-") ? (
                    <Link
                      className="inline-block mt-4 font-bold underline"
                      href={"/" + locale + "/account/membership"}
                    >
                      Vitrina+ ·{" "}
                      {locale === "es"
                        ? "Ver plan y facturas"
                        : "Plan and invoices"}
                    </Link>
                  ) : (
                    <div className="mt-5 grid gap-5 sm:grid-cols-[1fr_240px]">
                      <ol className="grid gap-3">
                        {order.events
                          .slice()
                          .reverse()
                          .map((event) => (
                            <li
                              key={event.id}
                              className="grid grid-cols-[8px_1fr] gap-3 text-sm"
                            >
                              <span className="mt-1.5 size-2 bg-[var(--action)]" />
                              <div>
                                <p className="font-semibold">
                                  {locale === "es"
                                    ? event.titleEs
                                    : event.titleEn}
                                </p>
                                <p className="mt-1 text-xs text-[var(--muted)]">
                                  {new Intl.DateTimeFormat(moneyLocale, {
                                    dateStyle: "medium",
                                    timeStyle: "short",
                                  }).format(event.occurredAt)}
                                </p>
                              </div>
                            </li>
                          ))}
                        {order.events.length === 0 &&
                        order.paymentStatus === "pending" ? (
                          <li className="text-sm text-[var(--muted)]">
                            <Link
                              prefetch={false}
                              className="underline"
                              href={`/${locale}/checkout/result?order=${order.id}`}
                            >
                              {locale === "es"
                                ? "Consultar pago pendiente"
                                : "Check pending payment"}
                            </Link>
                          </li>
                        ) : null}
                      </ol>
                      <div className="border-l border-[var(--line)] pl-5">
                        <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
                          ETA
                        </p>
                        <p className="mt-2 font-display text-lg font-semibold">
                          {order.etaAt
                            ? new Intl.DateTimeFormat(moneyLocale, {
                                dateStyle: "medium",
                              }).format(order.etaAt)
                            : "—"}
                        </p>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
          <aside className="grid content-start gap-5">
            <TimeMachine
              locale={locale}
              initialDate={clock.simulatedAt.toISOString()}
              initialSpeed={clock.speedMultiplier}
            />
            <section className="bg-[#111315] p-6 text-white">
              <Wallet size={28} />
              <p className="mt-5 text-xs uppercase tracking-[0.14em] text-white/60">
                {locale === "es" ? "Saldo a favor" : "Wallet credit"}
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold">
                {formatMoney(wallet.balanceMinor, "COP", moneyLocale)}
              </p>
              <p className="mt-3 text-xs leading-5 text-white/55">
                {locale === "es"
                  ? "Se acredita una sola vez si una entrega simulada falla."
                  : "Credited once if a simulated delivery fails."}
              </p>
            </section>
          </aside>
        </div>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
