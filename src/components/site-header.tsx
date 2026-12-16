"use client";

import {
  Basket,
  GlobeHemisphereWest,
  List,
  MagnifyingGlass,
  Moon,
  Sun,
  UserCircle,
  X,
} from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

const emptySubscribe = () => () => undefined;

export function SiteHeader() {
  const locale = useLocale();
  const t = useTranslations("navigation");
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const isDarkTheme = isHydrated && resolvedTheme === "dark";
  const [menuOpen, setMenuOpen] = useState(false);

  const switchLocale = () => {
    const nextLocale = locale === "es" ? "en" : "es";
    const nextPath = ["/explination", "/flow-diagram"].includes(pathname)
      ? `/${nextLocale}${pathname}`
      : pathname.replace(/^\/(es|en)(?=\/|$)/, `/${nextLocale}`);
    router.push(nextPath + window.location.search + window.location.hash);
  };

  const navItems = [
    [t("shop"), `/${locale}/shop`],
    [t("running"), `/${locale}/shop?category=running`],
    [t("cycling"), `/${locale}/shop?category=cycling`],
    [t("membership"), `/${locale}/membership`],
    [t("explanation"), `/${locale}/explanation`],
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-black/10 bg-[var(--canvas)] text-[var(--ink)] backdrop-blur-xl dark:border-white/10">
      <div className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between gap-1 px-2 sm:px-6 lg:px-10">
        <Link
          href={`/${locale}`}
          className="flex items-center gap-2"
          aria-label="Vitrina Sport"
        >
          <Image
            src="/brand/vitrina-mark.png"
            alt=""
            className="dark:brightness-0 dark:invert"
            width={34}
            height={34}
            priority
          />
          <span className="font-display text-base sm:text-xl font-bold tracking-[0.08em]">
            VITRINA
          </span>
        </Link>

        <nav
          className="hidden items-center gap-7 xl:flex"
          aria-label="Primary navigation"
        >
          {navItems.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="text-xs font-semibold uppercase tracking-[0.12em] hover:text-[var(--action)]"
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={switchLocale}
            className="header-icon-button inline-grid"
            aria-label={t("language")}
            title={t("language")}
          >
            <GlobeHemisphereWest size={20} aria-hidden="true" />
            <span className="sr-only">{locale === "es" ? "EN" : "ES"}</span>
          </button>
          <button
            type="button"
            onClick={() => setTheme(isDarkTheme ? "light" : "dark")}
            className="header-icon-button inline-grid"
            aria-label={isDarkTheme ? t("lightMode") : t("darkMode")}
            title={isDarkTheme ? t("lightMode") : t("darkMode")}
          >
            {isDarkTheme ? (
              <Sun size={20} aria-hidden="true" />
            ) : (
              <Moon size={20} aria-hidden="true" />
            )}
          </button>
          <Link
            href={`/${locale}/shop#catalog-search`}
            className="header-icon-button hidden sm:inline-grid"
            aria-label={t("search")}
            title={t("search")}
          >
            <MagnifyingGlass size={20} aria-hidden="true" />
          </Link>
          <Link
            href={`/${locale}/account`}
            className="header-icon-button hidden sm:inline-grid"
            aria-label={t("account")}
            title={t("account")}
          >
            <UserCircle size={20} aria-hidden="true" />
          </Link>
          <Link
            href={`/${locale}/cart`}
            className="header-icon-button relative inline-grid"
            aria-label={t("cart")}
            title={t("cart")}
          >
            <Basket size={21} aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="header-icon-button inline-grid xl:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? t("closeMenu") : t("menu")}
          >
            {menuOpen ? (
              <X size={22} aria-hidden="true" />
            ) : (
              <List size={22} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          className="max-h-[calc(100dvh-72px)] overflow-y-auto border-t border-[var(--line)] bg-[var(--canvas)] px-5 py-5 xl:hidden"
          aria-label="Mobile navigation"
        >
          <div className="grid gap-1">
            {[
              ...navItems,
              [t("account"), `/${locale}/account`],
              [t("search"), `/${locale}/shop#catalog-search`],
            ].map(([label, href]) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className="py-3 font-display text-2xl font-semibold"
              >
                {label}
              </Link>
            ))}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
