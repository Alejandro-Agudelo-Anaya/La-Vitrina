import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentMember } from "@/features/auth/services/session-service";
import {
  getGuestCart,
  getMemberCart,
  guestCookieValue,
  GUEST_COOKIE_NAME,
} from "@/features/cart/services/cart-service";
import { CheckoutForm } from "@/features/checkout/components/checkout-form";
import { isLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const member = await getCurrentMember();
  const address =
    member?.addresses.find((a) => a.isDefault) ?? member?.addresses[0];
  const handle = guestCookieValue(
    (await cookies()).get(GUEST_COOKIE_NAME)?.value,
  );
  if (!member && !handle) redirect(`/${locale}/cart`);
  const cart = member
    ? await getMemberCart(member.user.id)
    : await getGuestCart(handle!);
  if (
    cart.items.length === 0 ||
    cart.items.some((item) => item.quantity > item.stock)
  )
    redirect(`/${locale}/cart`);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 lg:px-12">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--action)]">
          Vitrina / checkout
        </p>
        <h1 className="mb-10 mt-3 max-w-3xl font-display text-5xl font-semibold leading-[0.95] sm:text-7xl">
          {locale === "es"
            ? "Termina con un pago seguro."
            : "Finish with a secure payment."}
        </h1>
        <CheckoutForm
          cart={cart}
          locale={locale}
          defaults={
            member
              ? {
                  firstName: member.profile.firstName,
                  lastName: member.profile.lastName,
                  documentId: member.profile.documentId,
                  phone: member.profile.phone.replace(/[^+0-9]/g, ""),
                  city: address?.city ?? "",
                  stateRegion: address?.stateRegion ?? "",
                  lineOne: address?.lineOne ?? "",
                  postalCode: address?.postalCode ?? "",
                }
              : undefined
          }
        />
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
