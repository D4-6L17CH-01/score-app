from django.core.management.base import BaseCommand
from django.db.models import Q
import math

from futbol.models import Season, Match, SeasonStrength, TeamStrength


class Command(BaseCommand):
    help = "Ajusta parámetro rho de Dixon-Coles por temporada"

    def add_arguments(self, parser):
        parser.add_argument("--league_id", type=int, default=None)
        parser.add_argument("--season_id", type=int, default=None)

    def handle(self, *args, **options):
        league_id = options["league_id"]
        season_id = options["season_id"]

        seasons = Season.objects.all()
        if league_id:
            seasons = seasons.filter(league_id=league_id)
        if season_id:
            seasons = seasons.filter(id=season_id)

        for s in seasons:
            ss = SeasonStrength.objects.filter(season=s).first()
            if not ss:
                continue
            matches = Match.objects.filter(season=s, score_ft_home__isnull=False, score_ft_away__isnull=False)
            obs_low = 0
            exp_low = 0.0
            for m in matches:
                ts1 = TeamStrength.objects.filter(season=s, team=m.team1).first()
                ts2 = TeamStrength.objects.filter(season=s, team=m.team2).first()
                if not ts1 or not ts2:
                    continue
                lam_h = math.exp(ts1.attack - ts2.defense + ss.home_advantage)
                lam_a = math.exp(ts2.attack - ts1.defense)
                p00 = math.exp(-(lam_h + lam_a))
                p01 = math.exp(-(lam_h + lam_a)) * lam_a
                p10 = math.exp(-(lam_h + lam_a)) * lam_h
                p11 = math.exp(-(lam_h + lam_a)) * lam_h * lam_a
                exp_low += p00 + p01 + p10 + p11
                if m.score_ft_home == 0 and m.score_ft_away == 0:
                    obs_low += 1
                if m.score_ft_home == 0 and m.score_ft_away == 1:
                    obs_low += 1
                if m.score_ft_home == 1 and m.score_ft_away == 0:
                    obs_low += 1
                if m.score_ft_home == 1 and m.score_ft_away == 1:
                    obs_low += 1
            rho = 0.0
            try:
                total = matches.count()
                exp_low_count = exp_low
                obs_low_rate = obs_low / total if total > 0 else 0.0
                exp_low_rate = exp_low_count / total if total > 0 else 0.0
                rho = max(-0.3, min(0.3, (obs_low_rate - exp_low_rate)))
            except Exception:
                rho = 0.0
            ss.dc_rho = rho
            ss.save()
            self.stdout.write(self.style.SUCCESS(f"OK DC {s.name} ({s.league.name}) rho={rho:.3f}"))