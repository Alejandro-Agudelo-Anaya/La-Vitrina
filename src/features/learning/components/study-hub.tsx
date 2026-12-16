"use client";
import { MagnifyingGlass, Copy, Check } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { guide, payloads, searchGuide, normalize } from "../data/guide";
import type { AppLocale } from "@/i18n/routing";

export function Example({
  label,
  json,
  es,
}: {
  label: string;
  json: string;
  es: boolean;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="min-w-0 overflow-hidden rounded-lg bg-[#101415] text-[#e6ebe9]">
      <div className="flex items-center justify-between gap-3 border-b border-white/20 px-4 py-2">
        <span className="break-all font-mono text-xs font-bold text-[#d7ff3f]">
          {label}
        </span>
        <button
          className="flex min-h-10 shrink-0 items-center gap-2 text-xs"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(json);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? (es ? "Copiado" : "Copied") : es ? "Copiar" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 sm:text-sm">
        {json}
      </pre>
    </div>
  );
}
export function StudyHub({ locale }: { locale: AppLocale }) {
  const es = locale === "es";
  const [query, setQuery] = useState("");
  const [current, setCurrent] = useState("demo");
  const input = useRef<HTMLInputElement>(null);
  const filtered = searchGuide(query);
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement !== input.current &&
        !e.metaKey &&
        !e.ctrlKey
      ) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const item of entries)
          if (item.isIntersecting) setCurrent(item.target.id);
      },
      { rootMargin: "-15% 0px -65% 0px" },
    );
    document
      .querySelectorAll("article[data-topic]")
      .forEach((el) => observer.observe(el));
    window.addEventListener("keydown", shortcut);
    return () => {
      observer.disconnect();
      window.removeEventListener("keydown", shortcut);
    };
  }, [query]);
  function number(id: string) {
    return String(guide.findIndex((m) => m.id === id) + 1).padStart(2, "0");
  }
  function mark(text: string) {
    const term = normalize(query.trim());
    const position = normalize(text).indexOf(term);
    if (!term || position < 0) return text;
    return (
      <>
        {text.slice(0, position)}
        <mark className="bg-[var(--signal)] text-black">
          {text.slice(position, position + term.length)}
        </mark>
        {text.slice(position + term.length)}
      </>
    );
  }
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-14">
      <aside className="sticky top-[73px] z-20 min-w-0 bg-[var(--canvas)] py-3 lg:top-24 lg:py-0">
        <label className="flex items-center gap-3 border border-[var(--muted)] bg-[var(--surface)] px-3 focus-within:ring-2 focus-within:ring-[var(--info)]">
          <MagnifyingGlass size={20} />
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (window.scrollY > 300)
                document
                  .getElementById("guide")
                  ?.scrollIntoView({ behavior: "instant" });
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQuery("");
            }}
            aria-label={es ? "Buscar en la guía" : "Search guide"}
            placeholder={
              es ? "Concepto, error o campo" : "Concept, error or field"
            }
            className="min-h-12 min-w-0 flex-1 text-sm outline-none"
          />
          <kbd className="font-mono text-xs">/</kbd>
        </label>
        <div className="my-3 flex items-center justify-between font-mono text-xs text-[var(--muted)]">
          <span aria-live="polite">
            {filtered.length} / {guide.length} {es ? "temas" : "topics"}
          </span>
          {query && (
            <button
              className="font-bold underline"
              onClick={() => setQuery("")}
            >
              {es ? "Limpiar" : "Clear"}
            </button>
          )}
        </div>
        <select
          aria-label={es ? "Ir al tema" : "Jump to topic"}
          value={filtered.some((m) => m.id === current) ? current : ""}
          onChange={(e) => {
            if (e.target.value) {
              window.location.hash = e.target.value;
              setCurrent(e.target.value);
            }
          }}
          className="min-h-10 w-full border border-[var(--line)] bg-[var(--surface)] px-2 text-sm lg:hidden"
        >
          <option value="">{es ? "Ir al tema" : "Jump to topic"}</option>
          {filtered.map((m) => (
            <option key={m.id} value={m.id}>
              {number(m.id)} · {m.title[locale]}
            </option>
          ))}
        </select>
        <nav
          aria-label={es ? "Índice de la guía" : "Guide index"}
          className="hidden max-h-[calc(100dvh-215px)] overflow-y-auto pr-2 lg:grid"
        >
          {filtered.map((m) => (
            <a
              key={m.id}
              href={`#${m.id}`}
              onClick={() => setCurrent(m.id)}
              aria-current={current === m.id ? "location" : undefined}
              className="flex items-baseline gap-3 border-l-2 border-transparent px-3 py-2.5 text-sm font-semibold hover:bg-[var(--surface-raised)] aria-current:border-[var(--ink)] aria-current:bg-[var(--surface-raised)]"
            >
              <span className="font-mono text-xs text-[var(--muted)]">
                {number(m.id)}
              </span>
              {m.title[locale]}
            </a>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        {!filtered.length && (
          <p className="py-10">
            {es
              ? "Sin resultados. Prueba con «102», «nonce», «abono» o «internalReference»."
              : "No results. Try 102, nonce or internalReference."}
          </p>
        )}
        {filtered.map((m) => {
          const samples = payloads(m.id);
          return (
            <article
              data-topic
              key={m.id}
              id={m.id}
              className="scroll-mt-60 border-t border-[var(--line)] pb-14 pt-6 lg:scroll-mt-24"
            >
              <div className="mb-4 flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-widest text-[var(--muted)]">
                <span className="bg-[var(--ink)] px-2 py-1 text-[var(--canvas)]">
                  {number(m.id)}
                </span>
                <a className="break-all hover:underline" href={`#${m.id}`}>
                  #{m.id}
                </a>
              </div>
              <h2 className="font-display text-3xl font-bold leading-tight sm:text-4xl">
                {mark(m.title[locale])}
              </h2>
              <p className="mt-4 max-w-3xl text-lg font-semibold leading-8">
                {mark(m.summary[locale])}
              </p>
              <div className="mt-6 grid max-w-3xl gap-5">
                {m.body[locale].map((t) => (
                  <p
                    className={
                      t.startsWith("Respuesta ·")
                        ? "border-l-4 border-[var(--action)] bg-[var(--surface)] p-5 leading-7"
                        : "leading-7 text-[var(--muted)]"
                    }
                    key={t}
                  >
                    {mark(t)}
                  </p>
                ))}
              </div>
              {samples.length > 0 && (
                <div className="mt-6 grid min-w-0 gap-3">
                  <p className="text-sm text-[var(--muted)]">
                    {es
                      ? "Ejemplos JSON abreviados con datos ficticios. Los marcadores se completan en el servidor."
                      : "Abbreviated JSON examples. The server fills in placeholders."}
                  </p>
                  {samples.map((x) => (
                    <Example key={x.label} {...x} es={es} />
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
