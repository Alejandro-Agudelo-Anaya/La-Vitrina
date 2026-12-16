import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentMember } from "@/features/auth/services/session-service";
import {
  JoinMembershipButton,
  MembershipSync,
} from "@/features/membership/components/join-membership-button";
import { hasMembershipAccess } from "@/features/membership/domain/entitlement";
import {
  billingState,
  getMemberMembership,
  getMembershipInvoices,
  getMembershipPlan,
} from "@/features/membership/services/membership-service";
import { formatMoney } from "@/features/catalog/domain/money";
import { isLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";
export default async function MemberPlanPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const member = await getCurrentMember();
  if (!member) redirect("/" + locale + "/account");
  const owner = member.user.id;
  const [membership, plan, invoices, state] = await Promise.all([
    getMemberMembership(owner),
    getMembershipPlan(),
    getMembershipInvoices(owner),
    billingState(owner),
  ]);
  const active = hasMembershipAccess(membership);
  const es = locale === "es";
  const moneyLocale = es ? "es-CO" : "en-US";
  const date = new Intl.DateTimeFormat(moneyLocale, {
    dateStyle: "medium",
    timeZone: "America/Bogota",
  });
  const changed =
    state.auto &&
    (state.amount !== plan?.priceMinor || state.currency !== plan?.currency);
  return (
    <>
      <SiteHeader />
      <MembershipSync />
      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        <Link
          className="text-sm font-bold underline underline-offset-4"
          href={"/" + locale + "/account"}
        >
          {es ? "← Mi cuenta" : "← My account"}
        </Link>
        <h1 className="my-7 font-display text-5xl font-semibold">
          {es ? "Tu membresía" : "Your membership"}
        </h1>
        <div className="grid gap-5 md:grid-cols-2">
          <section className="flex flex-col justify-between gap-8 bg-[#141819] p-6 text-white sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-4xl font-bold">Vitrina+</h2>
              <span className="bg-[var(--signal)] px-3 py-1 text-sm font-bold text-black">
                {active
                  ? es
                    ? "Activa"
                    : "Active"
                  : state.pending
                    ? es
                      ? "En proceso"
                      : "Pending"
                    : membership
                      ? es
                        ? "Sin acceso"
                        : "Inactive"
                      : es
                        ? "Sin plan"
                        : "No plan"}
              </span>
            </div>
            <div>
              {plan && (
                <p className="font-mono text-2xl">
                  {formatMoney(plan.priceMinor, plan.currency, moneyLocale)}{" "}
                  <span className="text-sm">COP / {es ? "mes" : "month"}</span>
                </p>
              )}
              {membership?.renewsAt && (
                <p className="mt-2 text-sm text-white/85">
                  {state.auto && !changed
                    ? es
                      ? "Próximo cobro · "
                      : "Next payment · "
                    : active
                      ? es
                        ? "Acceso hasta el "
                        : "Access until "
                      : es
                        ? "Venció el "
                        : "Expired on "}
                  {date.format(membership.renewsAt)}
                </p>
              )}
            </div>
            <Link
              className="flex min-h-12 items-center justify-center bg-[var(--signal)] px-4 font-bold text-black"
              href={
                "/" + locale + "/membership" + (active ? "#collection" : "")
              }
            >
              {active
                ? es
                  ? "Comprar exclusivos"
                  : "Shop exclusives"
                : es
                  ? "Ver plan"
                  : "See plan"}
            </Link>
          </section>
          <section className="border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8">
            <h2 className="mb-5 font-display text-2xl font-bold">
              {es ? "Renovación mensual" : "Monthly renewal"}
            </h2>
            {membership?.status === "past_due" && !state.pending && (
              <p
                role="status"
                className="mb-4 text-sm font-semibold text-[var(--action)]"
              >
                {es
                  ? "La renovación no se aprobó. Abre el plan para volver a suscribirte."
                  : "Renewal was declined. Open your plan to subscribe again."}
              </p>
            )}
            {!state.auto && !state.pending && (
              <p className="mb-4 text-sm leading-6">
                {es
                  ? "Autopago desactivado. No hay cobros programados."
                  : "Autopay off. No charges scheduled."}
              </p>
            )}
            {plan && (active || state.pending || state.auto) && (
              <JoinMembershipButton
                manage
                locale={locale}
                amount={plan.priceMinor}
                currency={plan.currency}
                auto={state.auto}
                period={membership?.renewsAt?.toISOString()}
                pending={state.pending}
                processUrl={state.processUrl}
                changed={changed}
              />
            )}
            {state.auto && (
              <p className="mt-4 text-xs leading-5 text-[var(--muted)]">
                {es
                  ? "Sandbox · El servidor comprueba vencimientos al visitar la tienda y al ejecutar la tarea de cobro."
                  : "Sandbox · Due dates are checked on store visits and billing job runs."}
              </p>
            )}
          </section>
        </div>
        <section className="mt-10">
          <h2 className="font-display text-2xl font-semibold">
            {es ? "Historial de facturación" : "Billing history"}
          </h2>
          <div className="mt-4 divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {!invoices.length && (
              <p className="py-5 text-sm">
                {es ? "Aún no hay facturas." : "No invoices yet."}
              </p>
            )}
            {invoices.map((i) => (
              <div
                key={i.id}
                className="flex flex-wrap items-center justify-between gap-3 py-5 text-sm"
              >
                <div>
                  <p className="font-semibold">
                    {date.format(i.periodStart)} → {date.format(i.periodEnd)}
                  </p>
                  <p className="mt-1 font-mono text-xs text-[var(--muted)]">
                    #{i.id.slice(0, 8)} ·{" "}
                    {i.simulated
                      ? es
                        ? "Simulada"
                        : "Simulated"
                      : i.status === "paid"
                        ? es
                          ? "Pagada · Sandbox"
                          : "Paid · Sandbox"
                        : i.status}
                  </p>
                </div>
                <span className="font-mono">
                  {formatMoney(i.amountMinor, i.currency, moneyLocale)} COP
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
