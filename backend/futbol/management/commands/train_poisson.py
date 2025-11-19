from typing import Dict, Tuple

from django.core.management.base import BaseCommand
from django.db.models import Sum, Count, Q

from futbol.models import Season, Match, Team, TeamStrength, SeasonStrength


class Command(BaseCommand):
    help = "Entrena fuerzas de ataque/defensa por temporada usando un modelo Poisson simple"

    def add_arguments(self, parser):
        parser.add_argument("--league_id", type=int, default=None)
        parser.add_argument("--season_id", type=int, default=None)
        parser.add_argument("--from_year", type=int, default=None)
        parser.add_argument("--to_year", type=int, default=None)

    def handle(self, *args, **options):
        league_id = options["league_id"]
        season_id = options["season_id"]
        from_year = options["from_year"]
        to_year = options["to_year"]

        seasons = Season.objects.all()
        if league_id:
            seasons = seasons.filter(league_id=league_id)
        if season_id:
            seasons = seasons.filter(id=season_id)
        if from_year:
            seasons = seasons.filter(name__startswith=str(from_year))
        if to_year:
            seasons = seasons.filter(name__contains=str(to_year))

        trained = 0
        for s in seasons:
            matches = Match.objects.filter(season=s, score_ft_home__isnull=False, score_ft_away__isnull=False)
            total_matches = matches.count()
            if total_matches == 0:
                continue

            total_goals = matches.aggregate(gf=Sum("score_ft_home") + Sum("score_ft_away"))
            total_goals_val = (total_goals.get("gf") or 0)
            home_goals = matches.aggregate(h=Sum("score_ft_home")).get("h") or 0
            away_goals = matches.aggregate(a=Sum("score_ft_away")).get("a") or 0

            league_mean_goals_per_team_match = (total_goals_val / (total_matches * 2)) if total_matches > 0 else 0.0
            home_rate = (home_goals / total_matches) if total_matches > 0 else 0.0
            away_rate = (away_goals / total_matches) if total_matches > 0 else 0.0

            eps = 1e-6
            home_adv = 0.0
            if home_rate > 0 and away_rate > 0:
                home_adv = (home_rate + eps) / (away_rate + eps)
                home_adv = 0.0 if home_adv <= 0 else __import__("math").log(home_adv)

            ss, _ = SeasonStrength.objects.get_or_create(season=s, defaults={"home_advantage": home_adv})
            ss.home_advantage = home_adv
            ss.save()

            teams = Team.objects.filter(Q(home_matches__season=s) | Q(away_matches__season=s)).distinct()
            for t in teams:
                tm = matches.filter(Q(team1=t) | Q(team2=t))
                tm_count = tm.count()
                if tm_count == 0:
                    atk = 0.0
                    dfn = 0.0
                else:
                    gf = (tm.filter(team1=t).aggregate(Sum("score_ft_home")).get("score_ft_home__sum") or 0) + (
                        tm.filter(team2=t).aggregate(Sum("score_ft_away")).get("score_ft_away__sum") or 0
                    )
                    ga = (tm.filter(team1=t).aggregate(Sum("score_ft_away")).get("score_ft_away__sum") or 0) + (
                        tm.filter(team2=t).aggregate(Sum("score_ft_home")).get("score_ft_home__sum") or 0
                    )
                    gf_rate = (gf + eps) / (tm_count + eps)
                    ga_rate = (ga + eps) / (tm_count + eps)
                    base = league_mean_goals_per_team_match + eps
                    atk = __import__("math").log(gf_rate / base)
                    dfn = __import__("math").log(base / ga_rate)

                ts, _ = TeamStrength.objects.get_or_create(season=s, team=t, defaults={"attack": atk, "defense": dfn})
                ts.attack = atk
                ts.defense = dfn
                ts.save()

            trained += 1
            self.stdout.write(self.style.SUCCESS(f"OK temporada {s.name} ({s.league.name})"))

        self.stdout.write(self.style.SUCCESS(f"Entrenamiento completado. Temporadas: {trained}"))