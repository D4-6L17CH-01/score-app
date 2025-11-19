"use client";

import { useEffect, useMemo, useState } from "react";

type League = { id: number; name: string };
type Season = { id: number; name: string; league_id: number };
type Team = { id: number; name: string };
type MatchItem = {
  id: number;
  date: string | null;
  round: string;
  team1: string;
  team2: string;
  score: { ft: [number | null, number | null] };
  league: string;
  season: string;
  status: "Finalizado" | "Próximo" | "Desconocido";
};

export default function Home() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<number | null>(null);
  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<number | null>(null);
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [onlyHome, setOnlyHome] = useState(false);
  const [onlyAway, setOnlyAway] = useState(false);
  const [fromDate, setFromDate] = useState<string | null>(null);
  const [toDate, setToDate] = useState<string | null>(null);
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [loading, setLoading] = useState(false);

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
      setTeams([]);
      setSelectedTeam(null);
      return;
    }
    fetch(`http://127.0.0.1:8000/api/seasons?league_id=${selectedLeague}`)
      .then((r) => r.json())
      .then((j) => setSeasons(j.seasons ?? []))
      .catch(() => setSeasons([]));
  }, [selectedLeague]);

  useEffect(() => {
    if (selectedLeague == null || selectedSeason == null) {
      setTeams([]);
      return;
    }
    const params = new URLSearchParams();
    params.set("league_id", String(selectedLeague));
    params.set("season_id", String(selectedSeason));
    fetch(`http://127.0.0.1:8000/api/teams?${params.toString()}`)
      .then((r) => r.json())
      .then((j) => setTeams(j.teams ?? []))
      .catch(() => setTeams([]));
  }, [selectedLeague, selectedSeason]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("page_size", String(pageSize));
    if (selectedLeague != null) params.set("league_id", String(selectedLeague));
    if (selectedSeason != null) params.set("season_id", String(selectedSeason));
    if (selectedTeam != null) params.set("team_id", String(selectedTeam));
    if (onlyHome) params.set("only_home", "1");
    if (onlyAway) params.set("only_away", "1");
    if (fromDate) params.set("from_date", fromDate);
    if (toDate) params.set("to_date", toDate);
    params.set("order", order);

    setLoading(true);
    fetch(`http://127.0.0.1:8000/api/matches?${params.toString()}`)
      .then((r) => r.json())
      .then((j) => {
        setMatches(j.matches ?? []);
        setTotal(j.total ?? 0);
      })
      .catch(() => {
        setMatches([]);
        setTotal(0);
      })
      .finally(() => setLoading(false));
  }, [selectedLeague, selectedSeason, selectedTeam, page, onlyHome, onlyAway, fromDate, toDate, order]);

  const goToPage = (p: number) => setPage(Math.min(Math.max(1, p), totalPages));

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950">
      <header className="sticky top-0 z-30 w-full border-b border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-emerald-600 text-white">⚽</span>
            <span className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Predicciones de Fútbol</span>
          </div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400">Beta</div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-12 gap-6 px-4 py-6">
        <aside className="col-span-12 md:col-span-4 lg:col-span-3 md:sticky md:top-20">
          <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-3 text-sm font-semibold text-zinc-800 dark:text-zinc-100">Filtros</h2>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-zinc-600 dark:text-zinc-400">Liga</label>
                <select
                  className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  value={selectedLeague ?? ""}
                  onChange={(e) => {
                    const id = e.target.value ? Number(e.target.value) : null;
                    setSelectedLeague(id);
                    setPage(1);
                  }}
                >
                  <option value="">Todas</option>
                  {leagues.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-zinc-600 dark:text-zinc-400">Temporada</label>
                <select
                  className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  value={selectedSeason ?? ""}
                  onChange={(e) => {
                    const id = e.target.value ? Number(e.target.value) : null;
                    setSelectedSeason(id);
                    setSelectedTeam(null);
                    setPage(1);
                  }}
                  disabled={selectedLeague == null}
                >
                  <option value="">Todas</option>
                  {seasons.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-zinc-600 dark:text-zinc-400">Equipo</label>
                <select
                  className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  value={selectedTeam ?? ""}
                  onChange={(e) => {
                    const id = e.target.value ? Number(e.target.value) : null;
                    setSelectedTeam(id);
                    setPage(1);
                  }}
                  disabled={selectedSeason == null}
                >
                  <option value="">Todos</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-zinc-600 dark:text-zinc-400">Fecha desde</label>
                  <input
                    type="date"
                    className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                    value={fromDate ?? ""}
                    onChange={(e) => {
                      setFromDate(e.target.value || null);
                      setPage(1);
                    }}
                    disabled={selectedSeason == null}
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-600 dark:text-zinc-400">Fecha hasta</label>
                  <input
                    type="date"
                    className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                    value={toDate ?? ""}
                    onChange={(e) => {
                      setToDate(e.target.value || null);
                      setPage(1);
                    }}
                    disabled={selectedSeason == null}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  className={`flex-1 rounded-md border px-3 py-2 text-sm transition-colors ${onlyHome ? "border-emerald-600 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400" : "border-zinc-300 text-zinc-700 dark:border-zinc-700 dark:text-zinc-300"}`}
                  onClick={() => {
                    setOnlyHome(!onlyHome);
                    if (!onlyHome) setOnlyAway(false);
                    setPage(1);
                  }}
                  disabled={selectedTeam == null}
                >
                  Solo local
                </button>
                <button
                  className={`flex-1 rounded-md border px-3 py-2 text-sm transition-colors ${onlyAway ? "border-emerald-600 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400" : "border-zinc-300 text-zinc-700 dark:border-zinc-700 dark:text-zinc-300"}`}
                  onClick={() => {
                    setOnlyAway(!onlyAway);
                    if (!onlyAway) setOnlyHome(false);
                    setPage(1);
                  }}
                  disabled={selectedTeam == null}
                >
                  Solo visitante
                </button>
              </div>

              <div>
                <label className="text-xs text-zinc-600 dark:text-zinc-400">Orden</label>
                <select
                  className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  value={order}
                  onChange={(e) => setOrder(e.target.value as "asc" | "desc")}
                >
                  <option value="desc">Más recientes primero</option>
                  <option value="asc">Más antiguos primero</option>
                </select>
              </div>
            </div>
          </div>
        </aside>

        <section className="col-span-12 md:col-span-8 lg:col-span-9">
          <div className="rounded-lg border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
              <div className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">Partidos</div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">{total} resultados</div>
            </div>

            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {loading && (
                Array.from({ length: pageSize }).map((_, i) => (
                  <li key={`sk-${i}`} className="px-4 py-3">
                    <div className="grid grid-cols-12 items-center gap-2">
                      <div className="col-span-2">
                        <div className="skeleton h-3 w-16 rounded"></div>
                        <div className="mt-2 skeleton h-3 w-20 rounded"></div>
                      </div>
                      <div className="col-span-7">
                        <div className="skeleton h-4 w-40 rounded"></div>
                        <div className="mt-2 skeleton h-3 w-24 rounded"></div>
                      </div>
                      <div className="col-span-3 flex justify-end">
                        <div className="skeleton h-6 w-14 rounded"></div>
                      </div>
                    </div>
                  </li>
                ))
              )}
              {!loading && matches.map((m) => (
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
                        <span className={`ml-2 inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${
                          m.status === "Finalizado"
                            ? "bg-emerald-600/15 text-emerald-700 dark:text-emerald-400"
                            : m.status === "Próximo"
                            ? "bg-sky-600/15 text-sky-700 dark:text-sky-400"
                            : "bg-zinc-600/15 text-zinc-700 dark:text-zinc-400"
                        }`}>{m.status}</span>
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">{m.league}</div>
                    </div>
                    <div className="col-span-3 flex items-center justify-end">
                      <span className="inline-flex min-w-[56px] items-center justify-center rounded bg-emerald-600 px-2 py-1 text-sm font-semibold text-white">
                        {(m.score.ft[0] ?? "-")}-{(m.score.ft[1] ?? "-")}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between px-4 py-3">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Página {page} de {totalPages}</div>
              <nav className="flex items-center gap-1" aria-label="Pagination">
                <button
                  className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  onClick={() => goToPage(page - 1)}
                  disabled={page <= 1}
                >
                  ◀
                </button>
                <button
                  className={`min-w-[32px] rounded-md border px-2 py-1 text-sm ${
                    page === 1
                      ? "border-emerald-600 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400"
                      : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  }`}
                  onClick={() => goToPage(1)}
                >
                  1
                </button>
                {page > 4 && (
                  <span className="px-1 text-zinc-500">…</span>
                )}
                {Array.from({ length: totalPages })
                  .slice(Math.max(1, page - 2), Math.min(totalPages + 1, page + 3))
                  .map((_, idx) => {
                    const p = Math.max(1, page - 2) + idx;
                    if (p === 1 || p === totalPages) return null;
                    return (
                      <button
                        key={p}
                        className={`min-w-[32px] rounded-md border px-2 py-1 text-sm ${
                          p === page
                            ? "border-emerald-600 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400"
                            : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                        }`}
                        onClick={() => goToPage(p)}
                      >
                        {p}
                      </button>
                    );
                  })}
                {page < totalPages - 3 && (
                  <span className="px-1 text-zinc-500">…</span>
                )}
                {totalPages > 1 && (
                  <button
                    className={`min-w-[32px] rounded-md border px-2 py-1 text-sm ${
                      page === totalPages
                        ? "border-emerald-600 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400"
                        : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    }`}
                    onClick={() => goToPage(totalPages)}
                  >
                    {totalPages}
                  </button>
                )}
                <button
                  className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  onClick={() => goToPage(page + 1)}
                  disabled={page >= totalPages}
                >
                  ▶
                </button>
              </nav>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
