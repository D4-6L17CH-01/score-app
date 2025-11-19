import json
from datetime import datetime
from typing import Any, Dict, List, Tuple

import requests
from django.core.management.base import BaseCommand

from futbol.models import League, Season, Team, Match


LEAGUE_CODES: List[Tuple[str, str]] = [
    ("Premier League", "en.1.json"),
    ("La Liga", "es.1.json"),
    ("Serie A", "it.1.json"),
    ("Bundesliga", "de.1.json"),
    ("Ligue 1", "fr.1.json"),
]


def season_strings(start_year: int = 2010, end_year: int = 2025) -> List[str]:
    seasons = []
    for y in range(start_year, end_year + 1):
        seasons.append(f"{y}-{(y + 1) % 100:02d}")
    return seasons


class Command(BaseCommand):
    help = "Importa todas las temporadas disponibles (2010-11 a 2025-26) para las cinco grandes ligas"

    def add_arguments(self, parser):
        parser.add_argument("--from", dest="from_year", type=int, default=2010)
        parser.add_argument("--to", dest="to_year", type=int, default=2025)

    def handle(self, *args, **options):
        from_year = options["from_year"]
        to_year = options["to_year"]
        seasons = season_strings(from_year, to_year)

        total_created = 0
        total_skipped = 0

        for league_name, code in LEAGUE_CODES:
            league, _ = League.objects.get_or_create(name=league_name)
            for season in seasons:
                url = f"https://raw.githubusercontent.com/openfootball/football.json/master/{season}/{code}"
                try:
                    resp = requests.get(url, timeout=30)
                    if resp.status_code == 404:
                        total_skipped += 1
                        continue
                    resp.raise_for_status()
                    payload: Dict[str, Any] = resp.json()
                except Exception:
                    total_skipped += 1
                    continue

                season_name = payload.get("name") or season
                season_obj, _ = Season.objects.get_or_create(name=season_name, league=league)

                matches = payload.get("matches") or []
                for m in matches:
                    t1_name = m.get("team1")
                    t2_name = m.get("team2")
                    if not t1_name or not t2_name:
                        continue
                    t1, _ = Team.objects.get_or_create(name=t1_name)
                    t2, _ = Team.objects.get_or_create(name=t2_name)

                    date_val = None
                    d = m.get("date")
                    if d:
                        try:
                            date_val = datetime.strptime(d, "%Y-%m-%d").date()
                        except ValueError:
                            date_val = None

                    ft = (m.get("score") or {}).get("ft") or [None, None]

                    obj, created = Match.objects.get_or_create(
                        season=season_obj,
                        date=date_val,
                        team1=t1,
                        team2=t2,
                        defaults={
                            "round": m.get("round") or "",
                            "score_ft_home": ft[0] if len(ft) > 0 else None,
                            "score_ft_away": ft[1] if len(ft) > 1 else None,
                        },
                    )
                    if created:
                        total_created += 1

                self.stdout.write(self.style.SUCCESS(f"OK {league_name} {season}: {len(matches)} partidos"))

        self.stdout.write(self.style.SUCCESS(f"Importación masiva terminada. Creados: {total_created}, omitidos/ausentes: {total_skipped}"))