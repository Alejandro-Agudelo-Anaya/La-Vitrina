"use client";

import { MagnifyingGlass } from "@phosphor-icons/react";
import { useMemo, useState } from "react";

import type { Locale } from "@/features/catalog/domain/product";
import { studyModules } from "@/features/learning/data/study-modules";

export function StudyHub({ locale }: { locale: Locale }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return studyModules;
    return studyModules.filter((module) =>
      [module.title.es, module.title.en, module.summary.es, module.summary.en, ...module.tags]
        .join(" ")
        .toLocaleLowerCase()
        .includes(term),
    );
  }, [query]);

  return <div className="grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
    <aside className="h-fit lg:sticky lg:top-28">
      <label className="flex items-center gap-3 border-b border-[var(--line)] py-3"><MagnifyingGlass /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={locale === "es" ? "Buscar concepto" : "Search concept"} className="min-w-0 flex-1 bg-transparent outline-none" /></label>
      <nav className="mt-6 grid gap-1" aria-label={locale === "es" ? "Módulos" : "Modules"}>{filtered.map((module) => <a key={module.id} href={`#${module.id}`} className="flex gap-3 px-2 py-3 text-sm hover:bg-[var(--surface-raised)]"><span className="font-mono text-xs text-[var(--action)]">{module.number}</span>{module.title[locale]}</a>)}</nav>
    </aside>
    <div className="grid gap-5">
      {filtered.map((module) => <article id={module.id} key={module.id} className="scroll-mt-28 border-t border-[var(--line)] py-7 first:border-t-0 first:pt-0"><div className="grid gap-5 sm:grid-cols-[72px_1fr]"><span className="font-mono text-sm text-[var(--action)]">{module.number}</span><div><h2 className="font-display text-3xl font-semibold sm:text-4xl">{module.title[locale]}</h2><p className="mt-4 max-w-3xl font-display text-lg leading-7">{module.summary[locale]}</p><div className="mt-6 grid gap-4">{module.body[locale].map((paragraph) => <p key={paragraph} className="max-w-3xl text-sm leading-7 text-[var(--muted)]">{paragraph}</p>)}</div><div className="mt-6 flex flex-wrap gap-2">{module.tags.map((tag) => <span key={tag} className="bg-[var(--surface-raised)] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em]">{tag}</span>)}</div></div></div></article>)}
      {filtered.length === 0 ? <p className="py-16 text-[var(--muted)]">{locale === "es" ? "No se encontraron conceptos." : "No concepts found."}</p> : null}
    </div>
  </div>;
}
