export default function HomePage() {
  return (
    <main className="grid min-h-screen place-items-center px-6">
      <section className="w-full max-w-5xl border-t border-current/20 pt-5">
        <p className="text-sm font-semibold uppercase tracking-widest">Vitrina Sport</p>
        <h1 className="mt-16 max-w-4xl text-5xl font-semibold leading-tight sm:text-7xl">
          Cada movimiento, a la vista.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-current/70">
          La base técnica ya está lista. Aquí comenzará la experiencia editorial de
          comercio deportivo.
        </p>
        <div className="mt-14 h-2 w-full bg-[var(--signal)]" />
      </section>
    </main>
  );
}
