import Image from "next/image";
import Link from "next/link";

import type { AppLocale } from "@/i18n/routing";
import { getMessages } from "@/i18n/messages";

export function SiteFooter({ locale }: { locale: AppLocale }) {
  const messages = getMessages(locale).footer;

  return (
    <footer className="border-t border-[var(--line)] bg-[var(--ink)] px-5 py-14 text-[var(--canvas)] sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-[1600px] gap-10 sm:grid-cols-[1fr_auto]">
        <div>
          <Link href={`/${locale}`} className="inline-flex items-center gap-3">
            <Image src="/brand/vitrina-mark.png" alt="" width={42} height={42} />
            <span className="font-display text-2xl font-bold tracking-[0.08em]">VITRINA</span>
          </Link>
          <p className="mt-4 max-w-sm text-sm text-[var(--canvas)]/65">{messages.tagline}</p>
        </div>
        <nav className="grid grid-cols-2 gap-x-10 gap-y-3 text-sm sm:grid-cols-4" aria-label="Footer navigation">
          <Link href={`/${locale}/explanation`}>{messages.documentation}</Link>
          <Link href={`/${locale}/diagram`}>{messages.diagrams}</Link>
          <Link href={`/${locale}/support`}>{messages.support}</Link>
          <Link href={`/${locale}/privacy`}>{messages.privacy}</Link>
        </nav>
      </div>
    </footer>
  );
}
