import { cookies } from "next/headers";
import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentMember } from "@/features/auth/services/session-service";
import { CartView } from "@/features/cart/components/cart-view";
import {
  getGuestCart,
  getMemberCart,
  GUEST_COOKIE_NAME,
} from "@/features/cart/services/cart-service";
import { isLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

interface CartPageProps {
  params: Promise<{ locale: string }>;
}

export default async function CartPage({ params }: CartPageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const member = await getCurrentMember();
  const handle = (await cookies()).get(GUEST_COOKIE_NAME)?.value;
  const cart = member
    ? await getMemberCart(member.user.id)
    : handle
      ? await getGuestCart(handle)
      : { currency: "COP", items: [] };

  return (
    <>
      <SiteHeader />
      <main><CartView initialCart={cart} locale={locale} /></main>
      <SiteFooter locale={locale} />
    </>
  );
}
