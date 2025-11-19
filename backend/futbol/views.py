from django.http import JsonResponse, HttpResponseBadRequest
from django.views.decorators.http import require_GET
from django.db.models import Q
from django.utils import timezone
import json
import math
from futbol.models import Match, SeasonStrength, TeamStrength, SeasonBTD, TeamBTD

from futbol.models import Match, Team, League, Season


@require_GET
def matches_api(request):
    league_id = request.GET.get("league_id")
    season_id = request.GET.get("season_id")
    team_id = request.GET.get("team_id")
    team1_id = request.GET.get("team1_id")
    team2_id = request.GET.get("team2_id")
    page = int(request.GET.get("page", "1") or 1)
    page_size = int(request.GET.get("page_size", "10") or 10)
    only_home = request.GET.get("only_home") == "1"
    only_away = request.GET.get("only_away") == "1"
    order = request.GET.get("order") or "desc"
    from_date = request.GET.get("from_date")
    to_date = request.GET.get("to_date")
    status_filter = request.GET.get("status")

    qs = Match.objects.select_related("team1", "team2", "season", "season__league")
    if league_id:
        qs = qs.filter(season__league_id=league_id)
    if season_id:
        qs = qs.filter(season_id=season_id)
    if team_id:
        qs = qs.filter(Q(team1_id=team_id) | Q(team2_id=team_id))
    if team1_id:
        qs = qs.filter(team1_id=team1_id)
    if team2_id:
        qs = qs.filter(team2_id=team2_id)
    if only_home:
        qs = qs.filter(team1_id=team_id) if team_id else qs
    if only_away:
        qs = qs.filter(team2_id=team_id) if team_id else qs
    if from_date:
        qs = qs.filter(date__gte=from_date)
    if to_date:
        qs = qs.filter(date__lte=to_date)
    if status_filter == "upcoming":
        today = timezone.now().date()
        qs = qs.filter(date__gt=today).filter(Q(score_ft_home__isnull=True) | Q(score_ft_away__isnull=True))
    elif status_filter == "finished":
        qs = qs.filter(score_ft_home__isnull=False, score_ft_away__isnull=False)

    qs = qs.order_by(("-date" if order == "desc" else "date"), ("-id" if order == "desc" else "id"))
    total = qs.count()
    start = (page - 1) * page_size
    end = start + page_size
    items = qs[start:end]

    today = timezone.now().date()
    data = []
    for m in items:
        status = "Desconocido"
        if m.score_ft_home is not None and m.score_ft_away is not None:
            status = "Finalizado"
        elif m.date and m.date > today:
            status = "Próximo"

        data.append({
            "id": m.id,
            "date": m.date.isoformat() if m.date else None,
            "round": m.round,
            "team1": m.team1.name,
            "team2": m.team2.name,
            "score": {"ft": [m.score_ft_home, m.score_ft_away]},
            "league": m.season.league.name,
            "season": m.season.name,
            "status": status,
        })
    return JsonResponse({
        "matches": data,
        "total": total,
        "page": page,
        "page_size": page_size,
    })


@require_GET
def leagues_api(request):
    data = [{"id": l.id, "name": l.name} for l in League.objects.all().order_by("name")]
    return JsonResponse({"leagues": data})


@require_GET
def teams_api(request):
    league_id = request.GET.get("league_id")
    season_id = request.GET.get("season_id")

    if not league_id and not season_id:
        data = [{"id": t.id, "name": t.name} for t in Team.objects.all().order_by("name")[:200]]
        return JsonResponse({"teams": data})

    mqs = Match.objects.all()
    if league_id:
        mqs = mqs.filter(season__league_id=league_id)
    if season_id:
        mqs = mqs.filter(season_id=season_id)

    ids = set()
    for tid in mqs.values_list("team1_id", flat=True):
        if tid:
            ids.add(tid)
    for tid in mqs.values_list("team2_id", flat=True):
        if tid:
            ids.add(tid)

    teams = Team.objects.filter(id__in=list(ids)).order_by("name")
    data = [{"id": t.id, "name": t.name} for t in teams]
    return JsonResponse({"teams": data})


@require_GET
def seasons_api(request):
    league_id = request.GET.get("league_id")
    qs = Season.objects.all()
    if league_id:
        qs = qs.filter(league_id=league_id)
    data = [{"id": s.id, "name": s.name, "league_id": s.league_id} for s in qs.order_by("name")]
    return JsonResponse({"seasons": data})


@require_GET
def coverage_api(request):
    from django.db.models import Min, Max, Count

    leagues = League.objects.all().order_by("name")
    payload = []
    total_matches = 0
    total_seasons = 0
    min_date_global = None
    max_date_global = None

    for l in leagues:
        agg = Match.objects.filter(season__league=l).aggregate(
            min_date=Min("date"),
            max_date=Max("date"),
            cnt=Count("id"),
        )
        seasons_cnt = Season.objects.filter(league=l).count()
        total_matches += agg.get("cnt") or 0
        total_seasons += seasons_cnt
        min_d = agg.get("min_date")
        max_d = agg.get("max_date")
        if min_d and (min_date_global is None or min_d < min_date_global):
            min_date_global = min_d
        if max_d and (max_date_global is None or max_d > max_date_global):
            max_date_global = max_d
        payload.append({
            "league": {"id": l.id, "name": l.name},
            "seasons": seasons_cnt,
            "matches": agg.get("cnt") or 0,
            "from_year": min_d.year if min_d else None,
            "to_year": max_d.year if max_d else None,
        })

    return JsonResponse({
        "leagues": payload,
        "summary": {
            "total_leagues": leagues.count(),
            "total_seasons": total_seasons,
            "total_matches": total_matches,
            "from_year": min_date_global.year if min_date_global else None,
            "to_year": max_date_global.year if max_date_global else None,
        },
    })


def _poisson_pmf(lmb: float, k: int) -> float:
    return math.exp(-lmb) * (lmb ** k) / math.factorial(k)


@require_GET
def upcoming_matches_api(request):
    league_id = request.GET.get("league_id")
    season_id = request.GET.get("season_id")
    page = int(request.GET.get("page", "1") or "1")
    page_size = int(request.GET.get("page_size", "10") or "10")
    qs = Match.objects.select_related("team1", "team2", "season", "season__league")
    today = timezone.now().date()
    qs = qs.filter(date__gt=today)
    if league_id:
        qs = qs.filter(season__league_id=league_id)
    if season_id:
        qs = qs.filter(season_id=season_id)
    total = qs.count()
    start = max(0, (page - 1) * page_size)
    end = start + page_size
    qs = qs.order_by("date", "id")[start:end]
    data = [
        {
            "id": m.id,
            "date": m.date.isoformat() if m.date else None,
            "team1": m.team1.name,
            "team2": m.team2.name,
            "league": m.season.league.name,
            "season": m.season.name,
        }
        for m in qs
    ]
    return JsonResponse({"matches": data, "total": total})


@require_GET
def predict_api(request):
    body = request.GET.get("match_id")
    match_id = None
    if body:
        try:
            match_id = int(body)
        except ValueError:
            return HttpResponseBadRequest("invalid match_id")
    if not match_id:
        try:
            payload = json.loads(request.body or "{}")
            match_id = int(payload.get("match_id"))
        except Exception:
            return HttpResponseBadRequest("missing match_id")

    try:
        m = Match.objects.select_related("team1", "team2", "season").get(id=match_id)
    except Match.DoesNotExist:
        return HttpResponseBadRequest("match not found")

    ss = SeasonStrength.objects.filter(season=m.season).first()
    ts1 = TeamStrength.objects.filter(season=m.season, team=m.team1).first()
    ts2 = TeamStrength.objects.filter(season=m.season, team=m.team2).first()
    lam_h = math.exp((ts1.attack if ts1 else 0.0) - (ts2.defense if ts2 else 0.0) + (ss.home_advantage if ss else 0.0))
    lam_a = math.exp((ts2.attack if ts2 else 0.0) - (ts1.defense if ts1 else 0.0))

    def prob_poisson(lh, la):
        ph = 0.0
        pd = 0.0
        pa = 0.0
        for i in range(0, 11):
            pi = _poisson_pmf(lh, i)
            for j in range(0, 11):
                pj = _poisson_pmf(la, j)
                if i > j:
                    ph += pi * pj
                elif i == j:
                    pd += pi * pj
                else:
                    pa += pi * pj
        return ph, pd, pa

    p_ph, p_pd, p_pa = prob_poisson(lam_h, lam_a)

    rho = ss.dc_rho if ss else 0.0
    dc_ph = 0.0
    dc_pd = 0.0
    dc_pa = 0.0
    best_dc = (0, 0, 0.0)
    over25_dc = 0.0
    over35_dc = 0.0
    for i in range(0, 11):
        pi = _poisson_pmf(lam_h, i)
        for j in range(0, 11):
            pj = _poisson_pmf(lam_a, j)
            p = pi * pj
            if (i == 0 and j == 0) or (i == 1 and j == 1):
                p *= (1.0 + rho)
            if (i == 0 and j == 1) or (i == 1 and j == 0):
                p *= (1.0 - rho)
            if i > j:
                dc_ph += p
            elif i == j:
                dc_pd += p
            else:
                dc_pa += p
            if p > best_dc[2]:
                best_dc = (i, j, p)
            if (i + j) >= 3:
                over25_dc += p
            if (i + j) >= 4:
                over35_dc += p

    s_btd = SeasonBTD.objects.filter(season=m.season).first()
    draw_base = s_btd.draw_rate if s_btd else 0.25
    best_poisson = (0, 0, 0.0)
    over25_poi = 0.0
    over35_poi = 0.0
    for i in range(0, 11):
        pi = _poisson_pmf(lam_h, i)
        for j in range(0, 11):
            pj = _poisson_pmf(lam_a, j)
            p = pi * pj
            if p > best_poisson[2]:
                best_poisson = (i, j, p)
            if (i + j) >= 3:
                over25_poi += p
            if (i + j) >= 4:
                over35_poi += p

    tb1 = TeamBTD.objects.filter(season=m.season, team=m.team1).first()
    tb2 = TeamBTD.objects.filter(season=m.season, team=m.team2).first()
    btd_diff = (tb1.skill if tb1 else 0.0) - (tb2.skill if tb2 else 0.0) + 0.1
    btd_sig = 1.0 / (1.0 + math.exp(-btd_diff))
    btd_ph = btd_sig
    btd_pa = 1.0 - btd_sig
    btd_pd = draw_base * math.exp(-abs(btd_diff))
    scale = btd_ph + btd_pa
    if scale > 0:
        btd_ph = btd_ph * (1.0 - btd_pd) / scale
        btd_pa = btd_pa * (1.0 - btd_pd) / scale
    btd_lh = lam_h
    btd_la = lam_a
    best_btd = (0, 0, 0.0)
    over25_btd = 0.0
    over35_btd = 0.0
    for i in range(0, 11):
        pi = _poisson_pmf(btd_lh, i)
        for j in range(0, 11):
            pj = _poisson_pmf(btd_la, j)
            p = pi * pj
            if p > best_btd[2]:
                best_btd = (i, j, p)
            if (i + j) >= 3:
                over25_btd += p
            if (i + j) >= 4:
                over35_btd += p

    today = timezone.now().date()
    last_h = Match.objects.filter(season=m.season).filter(Q(team1=m.team1) | Q(team2=m.team1)).filter(date__lt=today).order_by("-date")[:5]
    last_a = Match.objects.filter(season=m.season).filter(Q(team1=m.team2) | Q(team2=m.team2)).filter(date__lt=today).order_by("-date")[:5]
    def avg_goals(matches, team):
        g = 0
        c = 0
        for mm in matches:
            if mm.score_ft_home is None or mm.score_ft_away is None:
                continue
            if mm.team1_id == team.id:
                g += mm.score_ft_home
            else:
                g += mm.score_ft_away
            c += 1
        return (g / c) if c > 0 else None
    avg_h = avg_goals(last_h, m.team1)
    avg_a = avg_goals(last_a, m.team2)
    rf_lh = avg_h if avg_h is not None else lam_h
    rf_la = avg_a if avg_a is not None else lam_a
    rf_lh = rf_lh + 0.1
    rf_ph, rf_pd, rf_pa = prob_poisson(rf_lh, rf_la)
    best_rf = (0, 0, 0.0)
    over25_rf = 0.0
    over35_rf = 0.0
    for i in range(0, 11):
        pi = _poisson_pmf(rf_lh, i)
        for j in range(0, 11):
            pj = _poisson_pmf(rf_la, j)
            p = pi * pj
            if p > best_rf[2]:
                best_rf = (i, j, p)
            if (i + j) >= 3:
                over25_rf += p
            if (i + j) >= 4:
                over35_rf += p

    models = {
        "poisson": {
            "probabilities": {"home_win": p_ph, "draw": p_pd, "away_win": p_pa},
            "expected_goals": {"home": lam_h, "away": lam_a, "total": lam_h + lam_a},
            "scoreline": {"home": best_poisson[0], "away": best_poisson[1], "prob": best_poisson[2]},
            "totals": {"over25": over25_poi, "under25": 1.0 - over25_poi, "over35": over35_poi, "under35": 1.0 - over35_poi},
        },
        "dixon_coles": {
            "probabilities": {"home_win": dc_ph, "draw": dc_pd, "away_win": dc_pa},
            "expected_goals": {"home": lam_h, "away": lam_a, "total": lam_h + lam_a},
            "scoreline": {"home": best_dc[0], "away": best_dc[1], "prob": best_dc[2]},
            "totals": {"over25": over25_dc, "under25": 1.0 - over25_dc, "over35": over35_dc, "under35": 1.0 - over35_dc},
        },
        "btd": {
            "probabilities": {"home_win": btd_ph, "draw": btd_pd, "away_win": btd_pa},
            "expected_goals": {"home": btd_lh, "away": btd_la, "total": btd_lh + btd_la},
            "scoreline": {"home": best_btd[0], "away": best_btd[1], "prob": best_btd[2]},
            "totals": {"over25": over25_btd, "under25": 1.0 - over25_btd, "over35": over35_btd, "under35": 1.0 - over35_btd},
        },
        "recent_form": {
            "probabilities": {"home_win": rf_ph, "draw": rf_pd, "away_win": rf_pa},
            "expected_goals": {"home": rf_lh, "away": rf_la, "total": rf_lh + rf_la},
            "scoreline": {"home": best_rf[0], "away": best_rf[1], "prob": best_rf[2]},
            "totals": {"over25": over25_rf, "under25": 1.0 - over25_rf, "over35": over35_rf, "under35": 1.0 - over35_rf},
        },
    }
    final_ph = sum(v["probabilities"]["home_win"] for v in models.values()) / len(models)
    final_pd = sum(v["probabilities"]["draw"] for v in models.values()) / len(models)
    final_pa = sum(v["probabilities"]["away_win"] for v in models.values()) / len(models)
    final_lh = sum(v["expected_goals"]["home"] for v in models.values()) / len(models)
    final_la = sum(v["expected_goals"]["away"] for v in models.values()) / len(models)
    best_final = (0, 0, 0.0)
    over25_final = 0.0
    over35_final = 0.0
    for i in range(0, 11):
        pi = _poisson_pmf(final_lh, i)
        for j in range(0, 11):
            pj = _poisson_pmf(final_la, j)
            p = pi * pj
            if p > best_final[2]:
                best_final = (i, j, p)
            if (i + j) >= 3:
                over25_final += p
            if (i + j) >= 4:
                over35_final += p
    return JsonResponse({
        "match": {
            "id": m.id,
            "date": m.date.isoformat() if m.date else None,
            "team1": m.team1.name,
            "team2": m.team2.name,
            "league": m.season.league.name,
            "season": m.season.name,
        },
        "models": models,
        "final": {
            "probabilities": {"home_win": final_ph, "draw": final_pd, "away_win": final_pa},
            "expected_goals": {"home": final_lh, "away": final_la, "total": final_lh + final_la},
            "scoreline": {"home": best_final[0], "away": best_final[1], "prob": best_final[2]},
            "totals": {"over25": over25_final, "under25": 1.0 - over25_final, "over35": over35_final, "under35": 1.0 - over35_final},
        },
    })
