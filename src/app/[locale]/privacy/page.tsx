import { notFound } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { isLocale } from "@/i18n/routing";
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const es = locale === "es";
  const info = es
    ? [
        "Datos de la demostración",
        "Usa datos ficticios. Vitrina almacena el perfil, la dirección, los artículos, el importe y las referencias para gestionar tus pedidos de prueba.",
        "Las cookies mantienen la sesión y vinculan el carrito con este navegador. El laboratorio usa una cookie cifrada de una hora para los identificadores y el token de prueba.",
        "Con tu autorización Vitrina+ conserva un token cifrado para renovar el plan mensual en el sandbox. Desactivar el autopago en tu cuenta elimina la copia del token de la tienda. Se conserva el historial de pagos.",
        "En WebCheckout ingresas el medio de pago en Placetopay. En Gateway, Vitrina usa tarjetas de prueba predeterminadas. Los datos de contacto del pago se envían a Placetopay para procesarlo. Cerrar sesión no borra el historial.",
      ]
    : [
        "Demo data",
        "Use fictional data. Vitrina stores your profile, address, items, totals and references for test orders.",
        "Cookies maintain your session and browser cart. The lab stores test references and token in an encrypted one-hour cookie.",
        "With your consent, Vitrina+ stores an encrypted token for monthly sandbox renewals. Turning off autopay in your account removes the store’s copy of the token. Payment history remains available.",
        "WebCheckout collects payment details on Placetopay. Gateway uses preset test cards. Payment contact details are sent to Placetopay. Signing out keeps order history.",
      ];
  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-[70vh] max-w-3xl px-5 py-16">
        <h1 className="font-display text-4xl sm:text-5xl font-bold">
          {info[0]}
        </h1>
        {info.slice(1).map((t) => (
          <p key={t} className="mt-6 leading-8">
            {t}
          </p>
        ))}
        <Link
          className="mt-8 inline-block font-bold underline"
          href={`/${locale}/cart`}
        >
          {es ? "Ir al carrito" : "Open cart"} →
        </Link>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
