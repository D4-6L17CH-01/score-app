from django.core.management.base import BaseCommand
from django.db.models import Q, Count, F

from futbol.models import Season, Match, TeamBTD, SeasonBTD


class Command(BaseCommand):
    help = "Entrena un modelo Bradley-Terry simplificado por temporada"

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
            matches = Match.objects.filter(season=s, score_ft_home__isnull=False, score_ft_away__isnull=False)
            total = matches.count()
            if total == 0:
                continue
            draw_rate = matches.filter(score_ft_home=F("score_ft_away")).count() / total if total > 0 else 0.0
            sbtd, _ = SeasonBTD.objects.get_or_create(season=s, defaults={"draw_rate": draw_rate})
            sbtd.draw_rate = draw_rate
            sbtd.save()

            teams = set(list(matches.values_list("team1", flat=True)) + list(matches.values_list("team2", flat=True)))
            for team_id in teams:
                w_home = matches.filter(team1_id=team_id, score_ft_home__gt=F("score_ft_away")).count()
                w_away = matches.filter(team2_id=team_id, score_ft_away__gt=F("score_ft_home")).count()
                l_home = matches.filter(team1_id=team_id, score_ft_home__lt=F("score_ft_away")).count()
                l_away = matches.filter(team2_id=team_id, score_ft_away__lt=F("score_ft_home")).count()
                wins = w_home + w_away
                losses = l_home + l_away
                skill = 0.0
                try:
                    skill = __import__("math").log((wins + 1) / (losses + 1))
                except Exception:
                    skill = 0.0
                t, _ = TeamBTD.objects.get_or_create(season=s, team_id=team_id, defaults={"skill": skill})
                t.skill = skill
                t.save()
            self.stdout.write(self.style.SUCCESS(f"OK BTD {s.name} ({s.league.name})"))