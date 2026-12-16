import Link from "next/link";
import { recentCartOrders } from "@/features/checkout/services/checkout-service";
import { formatMoney } from "@/features/catalog/domain/money";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentMember } from "@/features/auth/services/session-service";
import { CartView } from "@/features/cart/components/cart-view";
import {
  getGuestCart,
  getMemberCart,
  guestCookieValue,
  GUEST_COOKIE_NAME,
} from "@/features/cart/services/cart-service";
import { isLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

interface CartPageProps {
  searchParams: Promise<{ notice?: string }>;
  params: Promise<{ locale: string }>;
}

export default async function CartPage({
  params,
  searchParams,
}: CartPageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { notice } = await searchParams;
  const member = await getCurrentMember();
  const handle = guestCookieValue(
    (await cookies()).get(GUEST_COOKIE_NAME)?.value,
  );
  const cart = member
    ? await getMemberCart(member.user.id)
    : handle
      ? await getGuestCart(handle)
      : { currency: "COP", items: [] };

  const historyHandle = member ? `owner:${member.user.id}` : handle;
  const recent = historyHandle ? await recentCartOrders(historyHandle) : [];
  const es = locale === "es";
  const labels: Record<string, string> = {
    pending: "Pendiente",
    approved: "Aprobado",
    rejected: "Rechazado",
    failed: "Fallido",
    cancelled: "Cancelado",
  };
  return (
    <>
      <SiteHeader />
      <main>
        {member && (notice === "adjusted" || notice === "deferred") && (
          <p
            role="status"
            className="bg-[var(--signal)] text-black px-5 py-4 text-center text-sm font-semibold"
          >
            {notice === "adjusted"
              ? es
                ? "Ajustamos las cantidades al combinar tus carritos según la disponibilidad. Revisa los productos antes de pagar."
                : "Quantities were adjusted to available stock when merging your carts. Review your items before paying."
              : es
                ? "Iniciaste sesión, pero no pudimos combinar los carritos. Revisa si falta algún producto antes de pagar."
                : "You are signed in, but we could not merge your carts. Check for missing items before paying."}
          </p>
        )}
        {recent.some((o) => o.status === "pending") && (
          <a
            className="block bg-[var(--signal)] p-4 text-center font-bold text-black"
            href="#recent"
          >
            {es
              ? "Tienes pagos pendientes. Consúltalos antes de volver a pagar."
              : "Pending payments. Check them before paying again."}{" "}
            ↓
          </a>
        )}
        <CartView initialCart={cart} locale={locale} />
        {recent.length > 0 && (
          <section
            id="recent"
            className="mx-auto max-w-[1400px] scroll-mt-24 px-5 pb-16 lg:px-12"
          >
            <h2 className="mb-5 font-display text-3xl font-semibold">
              {es ? "Pagos recientes" : "Recent payments"}
            </h2>
            {recent.map((o) => (
              <Link
                key={o.id}
                prefetch={false}
                className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] py-5 hover:underline"
                href={`/${locale}/checkout/result?order=${o.id}`}
              >
                <span className="font-mono text-sm">{o.reference}</span>
                <strong>
                  {formatMoney(o.amount, o.currency, es ? "es-CO" : "en-US")}
                </strong>
                <span>{es ? (labels[o.status] ?? o.status) : o.status} →</span>
              </Link>
            ))}
          </section>
        )}
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
