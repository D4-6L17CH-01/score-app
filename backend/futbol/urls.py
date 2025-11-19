from django.urls import path
from futbol import views

urlpatterns = [
    path("api/matches", views.matches_api, name="matches_api"),
    path("api/leagues", views.leagues_api, name="leagues_api"),
    path("api/teams", views.teams_api, name="teams_api"),
    path("api/seasons", views.seasons_api, name="seasons_api"),
    path("api/coverage", views.coverage_api, name="coverage_api"),
    path("api/upcoming", views.upcoming_matches_api, name="upcoming_matches_api"),
    path("api/predict", views.predict_api, name="predict_api"),
]