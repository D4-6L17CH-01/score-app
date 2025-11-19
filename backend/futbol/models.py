from django.db import models


class League(models.Model):
    name = models.CharField(max_length=100, unique=True)
    code = models.CharField(max_length=20, blank=True, default="")

    def __str__(self):
        return self.name


class Season(models.Model):
    name = models.CharField(max_length=100)
    league = models.ForeignKey(League, on_delete=models.CASCADE, related_name="seasons")
    year_start = models.IntegerField(null=True, blank=True)
    year_end = models.IntegerField(null=True, blank=True)

    class Meta:
        unique_together = ("name", "league")

    def __str__(self):
        return f"{self.league.name} {self.name}"


class Team(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120, blank=True, default="")

    class Meta:
        unique_together = ("name",)

    def __str__(self):
        return self.name


class Match(models.Model):
    season = models.ForeignKey(Season, on_delete=models.CASCADE, related_name="matches")
    round = models.CharField(max_length=50, blank=True, default="")
    date = models.DateField(null=True, blank=True)
    team1 = models.ForeignKey(Team, on_delete=models.PROTECT, related_name="home_matches")
    team2 = models.ForeignKey(Team, on_delete=models.PROTECT, related_name="away_matches")
    score_ft_home = models.IntegerField(null=True, blank=True)
    score_ft_away = models.IntegerField(null=True, blank=True)

    class Meta:
        indexes = [
            models.Index(fields=["season", "date"]),
        ]
        unique_together = ("season", "date", "team1", "team2")

    def __str__(self):
        return f"{self.team1} vs {self.team2} ({self.date})"


class SeasonStrength(models.Model):
    season = models.ForeignKey(Season, on_delete=models.CASCADE, related_name="strength")
    home_advantage = models.FloatField(default=0.0)
    dc_rho = models.FloatField(default=0.0)

    class Meta:
        unique_together = ("season",)


class TeamStrength(models.Model):
    season = models.ForeignKey(Season, on_delete=models.CASCADE, related_name="team_strengths")
    team = models.ForeignKey(Team, on_delete=models.CASCADE, related_name="strengths")
    attack = models.FloatField(default=0.0)
    defense = models.FloatField(default=0.0)

    class Meta:
        unique_together = ("season", "team")


class SeasonBTD(models.Model):
    season = models.ForeignKey(Season, on_delete=models.CASCADE, related_name="btd")
    draw_rate = models.FloatField(default=0.0)

    class Meta:
        unique_together = ("season",)


class TeamBTD(models.Model):
    season = models.ForeignKey(Season, on_delete=models.CASCADE, related_name="team_btd")
    team = models.ForeignKey(Team, on_delete=models.CASCADE, related_name="btd")
    skill = models.FloatField(default=0.0)

    class Meta:
        unique_together = ("season", "team")


class SeasonElo(models.Model):
    season = models.ForeignKey(Season, on_delete=models.CASCADE, related_name="elo")
    home_advantage = models.FloatField(default=100.0)
    k_factor = models.FloatField(default=20.0)

    class Meta:
        unique_together = ("season",)


class TeamElo(models.Model):
    season = models.ForeignKey(Season, on_delete=models.CASCADE, related_name="team_elo")
    team = models.ForeignKey(Team, on_delete=models.CASCADE, related_name="elo")
    rating = models.FloatField(default=1500.0)

    class Meta:
        unique_together = ("season", "team")
