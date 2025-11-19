type CoverageLeague = { league: { id: number; name: string }; seasons: number; matches: number; from_year: number | null; to_year: number | null };
type CoverageSummary = { total_leagues: number; total_seasons: number; total_matches: number; from_year: number | null; to_year: number | null };

async function loadCoverage(): Promise<{ leagues: CoverageLeague[]; summary: CoverageSummary }> {
  const res = await fetch("http://127.0.0.1:8000/api/coverage", { cache: "no-store" });
  if (!res.ok) return { leagues: [], summary: { total_leagues: 0, total_seasons: 0, total_matches: 0, from_year: null, to_year: null } };
  return res.json();
}

export default async function InfoPage() {
  const { leagues, summary } = await loadCoverage();
  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-500 to-emerald-700 p-8 text-white shadow">
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-7">
            <h1 className="text-3xl font-semibold">Predicciones de Fútbol</h1>
            <p className="mt-2 text-sm opacity-90">Explora datos históricos y próximos partidos de las ligas top para construir modelos de predicción.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="/historicos" className="inline-flex items-center rounded-md bg-white/95 px-4 py-2 text-sm font-medium text-emerald-700 shadow hover:bg-white">Históricos</a>
              <a href="/proximos" className="inline-flex items-center rounded-md bg-white/10 px-4 py-2 text-sm font-medium text-white ring-1 ring-white/40 hover:bg-white/15">Próximos</a>
              <a href="/predicciones" className="inline-flex items-center rounded-md bg-white/10 px-4 py-2 text-sm font-medium text-white ring-1 ring-white/40 hover:bg-white/15">Predicciones</a>
            </div>
          </div>
          <div className="col-span-12 md:col-span-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/10 p-4">
                <div className="text-xs">Ligas</div>
                <div className="text-3xl font-bold">{summary.total_leagues}</div>
              </div>
              <div className="rounded-xl bg-white/10 p-4">
                <div className="text-xs">Temporadas</div>
                <div className="text-3xl font-bold">{summary.total_seasons}</div>
              </div>
              <div className="rounded-xl bg-white/10 p-4">
                <div className="text-xs">Partidos</div>
                <div className="text-3xl font-bold">{summary.total_matches}</div>
              </div>
              <div className="rounded-xl bg-white/10 p-4">
                <div className="text-xs">Cobertura</div>
                <div className="text-3xl font-bold">{summary.from_year ?? "-"}–{summary.to_year ?? "-"}</div>
              </div>
            </div>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl"></div>
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Cobertura por liga</h2>
          <a href="/historicos" className="rounded-md border border-emerald-600 bg-white px-3 py-2 text-sm font-medium text-emerald-700 shadow-sm hover:bg-emerald-50 dark:bg-zinc-900 dark:text-emerald-400">Ver datos</a>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {leagues.map((l) => (
            <div key={l.league.id} className="animate-fade-in-up rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between">
                <div className="text-base font-medium text-zinc-900 dark:text-zinc-100">{l.league.name}</div>
                <div className="rounded bg-zinc-100 px-2 py-1 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">{l.from_year ?? "-"}–{l.to_year ?? "-"}</div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-zinc-700 dark:text-zinc-300">
                <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800/60">
                  <div className="text-xs">Temporadas</div>
                  <div className="text-lg font-semibold">{l.seasons}</div>
                </div>
                <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800/60">
                  <div className="text-xs">Partidos</div>
                  <div className="text-lg font-semibold">{l.matches}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Accesos rápidos</h2>
        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
          <a href="/historicos" className="animate-fade-in-up rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
            <div className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Históricos</div>
            <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Analiza temporadas pasadas y resultados finalizados.</div>
          </a>
          <a href="/proximos" className="animate-fade-in-up rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
            <div className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Próximos</div>
            <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Explora los partidos próximos por liga y equipo.</div>
          </a>
          <a href="/predicciones" className="animate-fade-in-up rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
            <div className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Predicciones</div>
            <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Integra y visualiza resultados de modelos de IA.</div>
          </a>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Modelos de predicción</h2>
        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="animate-fade-in-up rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Poisson por equipo</div>
            <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Estima goles esperados y probabilidades 1X2 a partir de fuerzas de ataque/defensa y localía.</div>
          </div>
          <div className="animate-fade-in-up rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Dixon–Coles</div>
            <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Corrige bajas anotaciones (0–1 goles) y mejora la calibración de empates y partidos cerrados.</div>
          </div>
          <div className="animate-fade-in-up rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Bradley–Terry (BTD)</div>
            <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Modela la probabilidad de victoria con tasa de empate, útil para 1X2 rápido y robusto.</div>
          </div>
          <div className="animate-fade-in-up rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Forma reciente</div>
            <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Promedia goles de últimos partidos para capturar dinámica reciente de cada equipo.</div>
          </div>
        </div>
        <div className="mt-4 rounded-xl border border-emerald-600/30 bg-emerald-50 p-5 text-emerald-800 shadow-sm dark:border-emerald-500/30 dark:bg-emerald-900/20 dark:text-emerald-300">
          <div className="text-base font-semibold">Análisis final</div>
          <div className="mt-1 text-sm">Combinamos las salidas de todos los modelos para obtener probabilidades 1X2 y goles esperados promediados, mejorando estabilidad y robustez.</div>
        </div>
      </section>
    </main>
  );
}