"""Public showtimes for UGC Ciné Cité Bordeaux Gambetta. No member data."""
import argparse
import html
import json
import re
import subprocess
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

PARIS = ZoneInfo("Europe/Paris")
ENDPOINT = "https://www.ugc.fr/showingsCinemaAjaxAction!getShowingsForCinemaPage.action?cinemaId=1"


def fetch(day, cache):
    if cache:
        return (cache / (day.isoformat() if day else "index")).read_text(encoding="utf-8")
    url = ENDPOINT + (day.strftime("&date=%d%%2F%m%%2F%Y") if day else "")
    return subprocess.check_output(["curl", "-fsS", "--max-time", "22", "--retry", "1", url]).decode()


def first(pattern, block):
    hit = re.search(pattern, block, re.S)
    return html.unescape(hit[1].strip()) if hit else ""


def cinema_index(page):
    movies = {}
    for block in re.split('id="bloc-showing-film-', page)[1:]:
        key = first(r'^(\d+)"', block)
        url = first(r'href="(https://www\.ugc\.fr/film_[^"]+)"', block)
        title = first(r'title="([^"]+)"', block)
        if not (key and url and title):
            continue
        year = first(r'Sortie le\s*<span[^>]*>[^<]*?(\d{4})', block)
        poster = first(r'data-src="(https://www\.ugc\.fr/dynamique/[^"]+)"', block)
        cast = first(r'\bAvec\s*<span[^>]*>([^<]+)', block)
        movies[key] = dict(title=title, url=url, year=year, poster=poster,
                           director=first(r'\bDe\s*<span[^>]*>([^<]+)', block),
                           cast=cast.split(", ") if cast else [],
                           genre=first('data-film-kind="([^",]+)', block),
                           runtime=first(r'\((\d+h\d+)\)', block), sessions=[])
    if not movies:
        raise ValueError("Programme UGC illisible")
    return movies


def parse_day(page, day, movies):
    rows = {}
    for button in re.findall(r'<button\b[^>]*\bdata-showing=".*?</button>', page, re.S):
        data = dict(re.findall('data-([a-zA-Z]+)="([^"]*)"', button))
        film = data.get("filmId")
        if data.get("cinemaId") != "1" or film not in movies:
            continue
        if data.get("seanceDate") != day.strftime("%d/%m/%Y"):
            continue
        hour = data.get("seanceHour", "")
        if not re.fullmatch(r'\d\d:\d\d', hour):
            continue
        start = datetime.fromisoformat(day.isoformat() + "T" + hour).replace(tzinfo=PARIS)
        booking = first(r"reservationSeances\.html\?id=(\d+)", button)
        if booking != data["showing"]:
            booking = ""
        rows[data["showing"]] = (film, [int(start.timestamp()), data.get("version", ""),
                                      first(r'Salle\s+(\d+)', button), first(r'fin (\d\d:\d\d)', button), booking])
    for key, row in rows.values():
        movies[key]["sessions"].append(row)
    return len(rows)


def build(cache=None):
    now = datetime.now(PARIS)
    today = now.date()
    page = fetch(None, cache)
    movies = cinema_index(page)
    # The day selector also lists special screenings beyond the usual cinema week.
    days = {today + timedelta(days=n) for n in range(10)}
    for value in re.findall(r'nav_date_(\d{4}-\d\d-\d\d)', page):
        day = date.fromisoformat(value)
        if today <= day <= today + timedelta(days=45):
            days.add(day)
    checked = []
    for day in sorted(days):
        try:
            count = parse_day(fetch(day, cache), day, movies)
            if count:
                checked.append(day.isoformat())
        except (OSError, ValueError, subprocess.SubprocessError) as exc:
            print(day, exc)
    if not checked or checked[0] > (today + timedelta(days=1)).isoformat():
        raise ValueError("Pas de données fiables pour aujourd’hui ou demain")
    for movie in movies.values():
        movie["sessions"].sort()
    return dict(updated=now.isoformat(timespec="seconds"), days=checked,
                movies={k: v for k, v in movies.items() if v["sessions"]})


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, help="Local snapshots of the public schedule")
    result = build(parser.parse_args().cache)
    Path("programme.json").write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":"))+"\n", encoding="utf-8")
    print(len(result["movies"]), "films,", len(result["days"]), "jours")
