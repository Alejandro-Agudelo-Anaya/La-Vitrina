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
        "Ayuda con tu pedido",
        "¿Cerraste la pestaña de pago? Abre el carrito en el mismo navegador y busca Pagos recientes. Si iniciaste sesión, también puedes consultar tus pedidos en la cuenta.",
        "Si el pago figura pendiente, consulta su estado antes de repetirlo. Si fue rechazado, conserva el carrito y elige otro medio. Si tienes un abono parcial vencido, guarda la referencia para revisión.",
        "En esta demostración solo se usan pagos de prueba. Para explicar un incidente, anota la referencia, la hora y el mensaje, sin contraseñas ni datos de tarjeta.",
      ]
    : [
        "Help with your order",
        "Closed the payment tab? Check recent payments in the same browser or visit your account orders.",
        "Check pending payments before trying again. Retry a rejected order from the cart. Keep the reference for any expired partial payment.",
        "Only test payments are supported. Record the reference, time and error without card details or passwords.",
      ];
  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-[70vh] max-w-3xl px-5 py-16">
        <h1 className="font-display text-5xl font-bold">{info[0]}</h1>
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
