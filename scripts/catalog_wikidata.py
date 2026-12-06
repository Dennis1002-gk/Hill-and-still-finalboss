"""Look for supplemental recording pointers in the public Wikidata query service."""

import argparse
import csv
import json
import re
import time
from collections import defaultdict
from pathlib import Path
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from .catalog_audit import ROOT, V3, YOUTUBE_ID, normalize

ENDPOINT = "https://query.wikidata.org/sparql"
USER_AGENT = "HillAndStillCatalogQA/1.0 (https://github.com/Dennis1002-gk/Hill-and-still-finalboss)"
FIELDS = ("HS_ID", "catalog", "title", "artist", "status", "wikidata_item", "youtube_id",
          "wikidata_performer_labels", "match_basis", "checked_on", "source")
PERFORMER_LANGUAGES = '"en","vi","ja","ko","es","fr","zh","id","de","pt","ru"'
FEATURE = re.compile(r"\s+(?:feat(?:uring)?\.?|ft\.?)\s+", re.I)


def unknown_rows(root):
    with (root / V3 / "catalog_playback_candidates.csv").open(encoding="utf-8", newline="") as file:
        selected = {}
        for row in csv.DictReader(file):
            if row["track_status"] == "UNKNOWN_VIDEO":
                selected.setdefault(row["HS_ID"], {key: row[key] for key in FIELDS[:4]})
    return sorted(selected.values(), key=lambda row: (row["catalog"] != "legacy", row["HS_ID"]))


def title_languages(title):
    languages = ["en", "vi"]
    if re.search(r"[\u3040-\u30ff]", title):
        languages.append("ja")
    if re.search(r"[\u3400-\u9fff]", title):
        languages.extend(["zh", "ja"])
    if re.search(r"[\uac00-\ud7af]", title):
        languages.append("ko")
    return list(dict.fromkeys(languages))


def query(rows):
    values = []
    for row in rows:
        titles = dict.fromkeys((row["title"], row["title"].title()))
        for title in titles:
            language_values = ' '.join(
                '("' + row["HS_ID"] + '" ' + json.dumps(title, ensure_ascii=False) + '@' + language + ')'
                for language in title_languages(title)
            )
            values.append(language_values)
    return f"""
SELECT DISTINCT ?hs ?item ?video ?performer ?credit WHERE {{
  VALUES (?hs ?name) {{ {' '.join(values)} }}
  ?item rdfs:label ?name; wdt:P1651 ?video; wdt:P175 ?performer.
  ?performer rdfs:label ?credit.
  FILTER(LANG(?credit) IN ({PERFORMER_LANGUAGES}))
}}
"""


def performer_evidence(artist, performers):
    expected = normalize(artist)
    labels = {label for variants in performers.values() for label in variants}
    names = {normalize(label): label for label in sorted(labels)}
    if expected and expected in names:
        return [names[expected]], "EXACT_PERFORMER_LABEL"
    credits = [normalize(credit) for credit in FEATURE.split(artist)]
    if len(credits) > 1 and all(credit and credit in names for credit in credits):
        return [names[credit] for credit in credits], "ALL_FEATURED_PERFORMERS"
    return [], ""


def request(rows):
    url = ENDPOINT + "?" + urlencode({"query": query(rows), "format": "json"})
    req = Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/sparql-results+json"})
    with urlopen(req, timeout=20) as response:
        return json.load(response)["results"]["bindings"]


def results(batch, bindings, checked_on):
    by_track = defaultdict(dict)
    for binding in bindings:
        fields = {key: data["value"] for key, data in binding.items()}
        video = fields["video"]
        item = fields["item"].rsplit("/", 1)[-1]
        if not YOUTUBE_ID.fullmatch(video) or not re.fullmatch(r"Q[0-9]+", item):
            continue
        performers = by_track[fields["hs"]].setdefault((item, video), defaultdict(set))
        performers[fields["performer"]].add(fields["credit"])

    for row in batch:
        found = False
        for (item, video), performers in sorted(by_track[row["HS_ID"]].items()):
            names, basis = performer_evidence(row["artist"], performers)
            if names:
                found = True
                yield dict(row, status="WIKIDATA_CANDIDATE", wikidata_item=item, youtube_id=video,
                           wikidata_performer_labels=" | ".join(names), match_basis=basis,
                           checked_on=checked_on, source=f"https://www.wikidata.org/wiki/{item}#P1651")
        if not found:
            yield dict(row, status="NO_EXACT_TITLE_PERFORMER_VIDEO", checked_on=checked_on, source=ENDPOINT)


def run(rows, checked_on, output, previous=None, *, pause=1.1, batch_size=16):
    if previous is not None:
        expected = {row["HS_ID"]: (row["catalog"], row["title"], row["artist"]) for row in rows}
        with previous.open(encoding="utf-8", newline="") as file:
            completed = [row for row in csv.DictReader(file)
                         if row["status"] in {"WIKIDATA_CANDIDATE", "NO_EXACT_TITLE_PERFORMER_VIDEO"}
                         and expected.get(row["HS_ID"]) == (row["catalog"], row["title"], row["artist"])]
    else:
        completed = []
    completed_ids = {row["HS_ID"] for row in completed}
    pending = [row for row in rows if row["HS_ID"] not in completed_ids]
    with output.open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=FIELDS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(completed)
        for start in range(0, len(pending), batch_size):
            batch = pending[start:start + batch_size]
            try:
                output_rows = list(results(batch, request(batch), checked_on))
            except (TimeoutError, URLError, ValueError) as error:
                print(f"{batch[0]['HS_ID']}–{batch[-1]['HS_ID']}: {error}", flush=True)
                output_rows = [dict(row, status="QUERY_UNAVAILABLE", checked_on=checked_on, source=ENDPOINT)
                               for row in batch]
                if getattr(error, "code", None) in {429, 503}:
                    retry_after = error.headers.get("Retry-After") if error.headers else None
                    print(f"Stopped on HTTP {error.code}. Retry-After: {retry_after or 'not provided'}", flush=True)
                    writer.writerows(output_rows)
                    writer.writerows(dict(row, status="NOT_QUERIED_RATE_LIMIT", checked_on=checked_on,
                                          source=ENDPOINT) for row in pending[start + len(batch):])
                    return
            writer.writerows(output_rows)
            file.flush()
            time.sleep(pause)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checked-on", required=True)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--resume-from", type=Path, help="Retain completed rows from a prior run")
    args = parser.parse_args()
    if args.resume_from and args.resume_from.resolve() == args.output.resolve():
        parser.error("--output must differ from --resume-from")
    pacing = {"pause": 3.0, "batch_size": 12} if args.resume_from else {}
    run(unknown_rows(ROOT), args.checked_on, args.output, args.resume_from, **pacing)


if __name__ == "__main__":
    main()
