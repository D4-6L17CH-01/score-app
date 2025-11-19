"use client";

import { useEffect, useMemo, useState } from "react";

type League = { id: number; name: string };
type Season = { id: number; name: string; league_id: number };
type UpcomingMatch = { id: number; date: string | null; team1: string; team2: string; league: string; season: string };

type ModelResult = { probabilities: { home_win: number; draw: number; away_win: number }; expected_goals: { home: number; away: number; total: number }; scoreline: { home: number; away: number; prob: number }; totals: { over25: number; under25: number; over35: number; under35: number } };
type Prediction = {
  match: UpcomingMatch & { id: number };
  models: { poisson: ModelResult; dixon_coles: ModelResult; btd: ModelResult; recent_form: ModelResult };
  final: ModelResult;
};

export default function PrediccionesPage() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<number | null>(null);
  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);
  const [upcoming, setUpcoming] = useState<UpcomingMatch[]>([]);
  const [totalUpcoming, setTotalUpcoming] = useState(0);
  const pageSize = 10;
  const [page, setPage] = useState(1);
  const [selectedMatch, setSelectedMatch] = useState<number | null>(null);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [selectedModel, setSelectedModel] = useState<"final" | "poisson" | "dixon_coles" | "btd" | "recent_form">("final");
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [loadingPred, setLoadingPred] = useState(false);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetch("http://127.0.0.1:8000/api/leagues")
      .then((r) => r.json())
      .then((j) => setLeagues(j.leagues ?? []))
      .catch(() => setLeagues([]));
  }, []);

  useEffect(() => {
    if (selectedLeague == null) {
      setSeasons([]);
      setSelectedSeason(null);
      return;
    }
    fetch(`http://127.0.0.1:8000/api/seasons?league_id=${selectedLeague}`)
      .then((r) => r.json())
      .then((j) => setSeasons(j.seasons ?? []))
      .catch(() => setSeasons([]));
  }, [selectedLeague]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedLeague != null) params.set("league_id", String(selectedLeague));
    if (selectedSeason != null) params.set("season_id", String(selectedSeason));
    params.set("page", String(page));
    params.set("page_size", String(pageSize));
    setLoadingMatches(true);
    fetch(`http://127.0.0.1:8000/api/upcoming?${params.toString()}`)
      .then((r) => r.json())
      .then((j) => {
        setUpcoming(j.matches ?? []);
        setTotalUpcoming(j.total ?? 0);
      })
      .catch(() => setUpcoming([]))
      .finally(() => setLoadingMatches(false));
  }, [selectedLeague, selectedSeason, page]);

  useEffect(() => {
    if (!selectedMatch) {
      setPrediction(null);
      return;
    }
    setLoadingPred(true);
    fetch(`http://127.0.0.1:8000/api/predict?match_id=${selectedMatch}`)
      .then((r) => r.json())
      .then((j) => setPrediction(j))
      .catch(() => setPrediction(null))
      .finally(() => setLoadingPred(false));
  }, [selectedMatch]);

  const formatPct = (p: number) => `${Math.round(p * 1000) / 10}%`;
  const currentModel: ModelResult | null = prediction ? (selectedModel === "final" ? prediction.final : prediction.models[selectedModel]) : null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">Predicciones</h1>
          <div className="text-xs text-zinc-500 dark:text-zinc-400">Selecciona un partido próximo</div>
        </div>

        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-12 md:col-span-4">
            <label className="text-xs text-zinc-600 dark:text-zinc-400">Liga</label>
            <select className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" value={selectedLeague ?? ""} onChange={(e) => { const id = e.target.value ? Number(e.target.value) : null; setSelectedLeague(id); setSelectedSeason(null); setSelectedMatch(null); }}>
              <option value="">Todas</option>
              {leagues.map((l) => (<option key={l.id} value={l.id}>{l.name}</option>))}
            </select>
          </div>
          <div className="col-span-12 md:col-span-4">
            <label className="text-xs text-zinc-600 dark:text-zinc-400">Temporada</label>
            <select className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" value={selectedSeason ?? ""} onChange={(e) => { const id = e.target.value ? Number(e.target.value) : null; setSelectedSeason(id); setSelectedMatch(null); }} disabled={selectedLeague == null}>
              <option value="">Todas</option>
              {seasons.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
            </select>
          </div>
          <div className="col-span-12 md:col-span-4"></div>
        </div>

        <div className="mt-6">
          {loadingMatches && (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {Array.from({ length: 6 }).map((_, i) => (
                <li key={`sk-${i}`} className="px-4 py-3">
                  <div className="grid grid-cols-12 items-center gap-2">
                    <div className="col-span-2"><div className="skeleton h-3 w-16 rounded"></div><div className="mt-2 skeleton h-3 w-20 rounded"></div></div>
                    <div className="col-span-7"><div className="skeleton h-4 w-40 rounded"></div><div className="mt-2 skeleton h-3 w-24 rounded"></div></div>
                    <div className="col-span-3 flex justify-end"><div className="skeleton h-8 w-24 rounded"></div></div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {!loadingMatches && (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {upcoming.map((m) => (
                <li key={m.id} className="group px-4 py-3 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40 animate-fade-in-up">
                  <div className="grid grid-cols-12 items-center gap-2">
                    <div className="col-span-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <div>{m.date ?? "-"}</div>
                      <div className="mt-0.5">{m.season}</div>
                    </div>
                    <div className="col-span-7">
                      <div className="flex items-center justify-start gap-2">
                        <span className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{m.team1}</span>
                        <span className="text-xs text-zinc-400">vs</span>
                        <span className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{m.team2}</span>
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">{m.league}</div>
                    </div>
                    <div className="col-span-3 flex items-center justify-end">
                      <button className="inline-flex items-center rounded-md border border-emerald-600 bg-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow hover:bg-emerald-700" onClick={() => { setSelectedMatch(m.id); setShowModal(true); }}>
                        Predecir
                      </button>
                    </div>
                  </div>
                </li>
              ))}
              {upcoming.length === 0 && (
                <li className="px-4 py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">No hay partidos próximos con los filtros actuales</li>
              )}
            </ul>
          )}
          <div className="mt-4 flex items-center justify-between">
            <div className="text-xs text-zinc-500 dark:text-zinc-400">Página {page} de {Math.max(1, Math.ceil(totalUpcoming / pageSize))}</div>
            <nav className="flex items-center gap-1" aria-label="Pagination">
              <button className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200" onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1}>◀</button>
              <button className={`min-w-[32px] rounded-md border px-2 py-1 text-sm ${page === 1 ? "border-emerald-600 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400" : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"}`} onClick={() => setPage(1)}>1</button>
              {page > 4 && (<span className="px-1 text-zinc-500">…</span>)}
              {Array.from({ length: Math.max(1, Math.ceil(totalUpcoming / pageSize)) }).slice(Math.max(1, page - 2), Math.min(Math.max(1, Math.ceil(totalUpcoming / pageSize)) + 1, page + 3)).map((_, idx) => { const totalPages = Math.max(1, Math.ceil(totalUpcoming / pageSize)); const p = Math.max(1, page - 2) + idx; if (p === 1 || p === totalPages) return null; return (<button key={p} className={`min-w-[32px] rounded-md border px-2 py-1 text-sm ${p === page ? "border-emerald-600 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400" : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"}`} onClick={() => setPage(p)}>{p}</button>); })}
              {page < Math.max(1, Math.ceil(totalUpcoming / pageSize)) - 3 && (<span className="px-1 text-zinc-500">…</span>)}
              {Math.max(1, Math.ceil(totalUpcoming / pageSize)) > 1 && (<button className={`min-w-[32px] rounded-md border px-2 py-1 text-sm ${page === Math.max(1, Math.ceil(totalUpcoming / pageSize)) ? "border-emerald-600 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400" : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"}`} onClick={() => setPage(Math.max(1, Math.ceil(totalUpcoming / pageSize)))}>{Math.max(1, Math.ceil(totalUpcoming / pageSize))}</button>)}
              <button className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200" onClick={() => setPage(Math.min(Math.max(1, Math.ceil(totalUpcoming / pageSize)), page + 1))} disabled={page >= Math.max(1, Math.ceil(totalUpcoming / pageSize))}>▶</button>
            </nav>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="fixed inset-0 z-40 animate-fade-in">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowModal(false)}></div>
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="animate-zoom-in w-full max-w-3xl rounded-xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
              <div className="max-h-[85vh] overflow-y-auto p-6">
                <div className="flex items-center justify-between">
                  <div className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    {prediction ? `${prediction.match.team1} vs ${prediction.match.team2}` : "Predicción"}
                  </div>
                  <button className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200" onClick={() => setShowModal(false)}>Cerrar</button>
                </div>
                {!prediction && (
                  <div className="mt-6 text-center text-sm text-zinc-600 dark:text-zinc-400">Calculando predicción…</div>
                )}
                {prediction && (
                  <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div>
                      <label className="text-xs text-zinc-600 dark:text-zinc-400">Modelo</label>
                      <select className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" value={selectedModel} onChange={(e) => setSelectedModel(e.target.value as any)}>
                        <option value="final">Final</option>
                        <option value="poisson">Poisson</option>
                        <option value="dixon_coles">Dixon–Coles</option>
                        <option value="btd">BTD</option>
                        <option value="recent_form">Forma reciente</option>
                      </select>
                    </div>
                    <div className="rounded-lg bg-zinc-50 p-3 text-center dark:bg-zinc-800/60">
                      <div className="text-xs text-zinc-600 dark:text-zinc-400">Scoreline</div>
                      <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{currentModel ? `${currentModel.scoreline.home}-${currentModel.scoreline.away}` : "-"}</div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">{currentModel ? formatPct(currentModel.scoreline.prob) : ""}</div>
                    </div>
                    <div className="rounded-lg bg-zinc-50 p-3 text-center dark:bg-zinc-800/60">
                      <div className="text-xs text-zinc-600 dark:text-zinc-400">Over/Under</div>
                      <div className="mt-1 grid grid-cols-2 gap-1 text-xs">
                        <div>O2.5 {currentModel ? formatPct(currentModel.totals.over25) : "-"}</div>
                        <div>U2.5 {currentModel ? formatPct(currentModel.totals.under25) : "-"}</div>
                        <div>O3.5 {currentModel ? formatPct(currentModel.totals.over35) : "-"}</div>
                        <div>U3.5 {currentModel ? formatPct(currentModel.totals.under35) : "-"}</div>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-lg bg-zinc-50 p-4 text-center dark:bg-zinc-800/60">
                      <div className="text-xs text-zinc-600 dark:text-zinc-400">Local</div>
                      <div className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">{currentModel?.expected_goals.home.toFixed(2) ?? "-"}</div>
                    </div>
                    <div className="rounded-lg bg-zinc-50 p-4 text-center dark:bg-zinc-800/60">
                      <div className="text-xs text-zinc-600 dark:text-zinc-400">Visitante</div>
                      <div className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">{currentModel?.expected_goals.away.toFixed(2) ?? "-"}</div>
                    </div>
                    <div className="rounded-lg bg-zinc-50 p-4 text-center dark:bg-zinc-800/60">
                      <div className="text-xs text-zinc-600 dark:text-zinc-400">Total</div>
                      <div className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">{currentModel?.expected_goals.total.toFixed(2) ?? "-"}</div>
                    </div>
                  </div>
                  <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Ranking por confianza de scoreline</div>
                    <ul className="mt-2 space-y-2">
                      {Object.entries(prediction.models)
                        .map(([name, res]) => ({ name, prob: res.scoreline.prob }))
                        .sort((a, b) => b.prob - a.prob)
                        .map((r) => (
                          <li key={r.name} className="flex items-center justify-between text-xs">
                            <span className="text-zinc-700 dark:text-zinc-300">{r.name.replace("_", " ")}</span>
                            <span className="font-medium text-zinc-900 dark:text-zinc-100">{formatPct(r.prob)}</span>
                          </li>
                        ))}
                    </ul>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {Object.entries(prediction.models).map(([name, res]) => (
                      <div key={name} className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                        <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{name.replace("_", " ")}</div>
                        <div className="mt-2 space-y-2">
                          <div className="flex items-center justify-between text-xs"><span className="text-zinc-600 dark:text-zinc-400">Local</span><span className="font-medium text-emerald-700 dark:text-emerald-400">{formatPct(res.probabilities.home_win)}</span></div>
                          <div className="flex items-center justify-between text-xs"><span className="text-zinc-600 dark:text-zinc-400">Empate</span><span className="font-medium text-zinc-700 dark:text-zinc-200">{formatPct(res.probabilities.draw)}</span></div>
                          <div className="flex items-center justify-between text-xs"><span className="text-zinc-600 dark:text-zinc-400">Visitante</span><span className="font-medium text-sky-700 dark:text-sky-400">{formatPct(res.probabilities.away_win)}</span></div>
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                          <div className="rounded bg-zinc-50 p-2 text-xs dark:bg-zinc-800/60"><div>Local</div><div className="font-semibold">{res.expected_goals.home.toFixed(2)}</div></div>
                          <div className="rounded bg-zinc-50 p-2 text-xs dark:bg-zinc-800/60"><div>Visitante</div><div className="font-semibold">{res.expected_goals.away.toFixed(2)}</div></div>
                          <div className="rounded bg-zinc-50 p-2 text-xs dark:bg-zinc-800/60"><div>Total</div><div className="font-semibold">{res.expected_goals.total.toFixed(2)}</div></div>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                          <div className="rounded bg-zinc-50 p-2 dark:bg-zinc-800/60">O2.5 {formatPct(res.totals.over25)}</div>
                          <div className="rounded bg-zinc-50 p-2 dark:bg-zinc-800/60">U2.5 {formatPct(res.totals.under25)}</div>
                          <div className="rounded bg-zinc-50 p-2 dark:bg-zinc-800/60">O3.5 {formatPct(res.totals.over35)}</div>
                          <div className="rounded bg-zinc-50 p-2 dark:bg-zinc-800/60">U3.5 {formatPct(res.totals.under35)}</div>
                          <div className="col-span-2 rounded bg-zinc-50 p-2 text-center dark:bg-zinc-800/60">Scoreline {res.scoreline.home}-{res.scoreline.away} ({formatPct(res.scoreline.prob)})</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}