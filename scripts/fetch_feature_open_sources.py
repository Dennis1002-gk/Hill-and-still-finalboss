"""Collect public Wikidata recording links and AcousticBrainz evidence in a local folder."""

import argparse
import csv
import hashlib
import json
import re
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from .feature_completion import SPOTIFY_ID, V3, read_tracks

AGENT = "HillAndStillFeatureAudit/1.0 (https://github.com/Dennis1002-gk/Hill-and-still-finalboss)"
WDQS = "https://query.wikidata.org/sparql"
WBAPI = "https://www.wikidata.org/w/api.php"
AB = "https://acousticbrainz.org/api/v1/"
MB_RECORDING = "https://musicbrainz.org/ws/2/recording/"
FEATURES = ";".join(("rhythm.bpm", "rhythm.danceability", "tonal.key_key",
                     "tonal.key_scale", "metadata.tags"))
MBID = re.compile(r"[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}")
PRIOR_CANDIDATES = {
    "S027": "8161a810-91d2-45fd-86d4-577c9c405705",
    "S197": "0cdc9b5b-b16b-4ff1-9f16-5b4ba76f1c17",
    "S198": "ec04e3c5-0548-4e73-bfc3-19a26108f302",
    "S199": "40bd0203-bc3f-4b15-9ab3-ceeb2ef35d7a",
}


def chunks(values, size):
    for start in range(0, len(values), size):
        yield values[start:start + size]


def public_json(endpoint, params):
    url = endpoint + "?" + urlencode(params)
    request = Request(url, headers={"User-Agent": AGENT, "Accept": "application/json"})
    with urlopen(request, timeout=22) as response:
        raw = response.read()
    return json.loads(raw), hashlib.sha256(raw).hexdigest()


def get_crosswalk():
    with (V3 / "feature_staging_1516.csv").open(encoding="utf-8-sig", newline="") as file:
        ids = sorted({row["Recording_ID_stored"] for row in csv.DictReader(file)
                      if SPOTIFY_ID.fullmatch(row["Recording_ID_stored"])})
    records = []
    queried = 0
    errors = []
    for group in chunks(ids, 90):
        values = " ".join(json.dumps(i) for i in group)
        query = ("SELECT DISTINCT ?sp ?mb ?item WHERE { VALUES ?sp {" + values +
                 "} ?item wdt:P2207 ?sp. OPTIONAL { ?item wdt:P4404 ?mb. } }")
        try:
            payload, checksum = public_json(WDQS, {"query": query, "format": "json"})
            records.extend({**{k: v["value"] for k, v in row.items()}, "query_sha256": checksum}
                           for row in payload["results"]["bindings"])
            queried += len(group)
        except (URLError, TimeoutError) as error:
            errors.append(str(error))
            if isinstance(error, HTTPError) and error.code in {429, 503}:
                break
        time.sleep(3)
    return {"total": len(ids), "queried": queried, "rows": records, "errors": errors}


def claims(entity, prop):
    return [statement for statement in entity.get("claims", {}).get(prop, [])
            if statement.get("rank") != "deprecated" and statement["mainsnak"].get("datavalue")]


def values(entity, prop):
    return [statement["mainsnak"]["datavalue"]["value"] for statement in claims(entity, prop)]


def entity_data(ids, props):
    results = {}
    for group in chunks(sorted(ids), 25):
        payload, _ = public_json(WBAPI, {"action": "wbgetentities", "ids": "|".join(group),
                                         "props": props, "format": "json"})
        results.update(payload.get("entities", {}))
    return results


def core_recordings(ids):
    results, errors = {}, {}
    for mbid in sorted(ids):
        endpoint = MB_RECORDING + mbid
        try:
            record, digest = public_json(endpoint, {"inc": "artist-credits", "fmt": "json"})
            results[mbid] = {
                "id": record.get("id"), "title": record.get("title"),
                "artist_credit": record.get("artist-credit", []), "length": record.get("length"),
                "disambiguation": record.get("disambiguation", ""),
                "url": endpoint + "?inc=artist-credits&fmt=json", "sha256": digest,
            }
        except (URLError, TimeoutError) as error:
            errors[mbid] = str(error)
            if isinstance(error, HTTPError) and error.code in {429, 503}:
                break
        time.sleep(1.25)
    return results, errors


def snapshot(crosswalk, checked_on, output):
    from .feature_open_evidence import mapping_status
    item_ids = {row["item"].rsplit("/", 1)[-1] for row in crosswalk["rows"] if row.get("mb")}
    entities = entity_data(item_ids, "claims|labels|info")
    artists = {artist["id"] for entity in entities.values() for artist in values(entity, "P175")
               if isinstance(artist, dict) and "id" in artist}
    names = entity_data(artists, "labels")
    items = {}
    for qid, entity in entities.items():
        items[qid] = {
            "revision": entity.get("lastrevid"),
            "types": [item["id"] for item in values(entity, "P31") if isinstance(item, dict) and "id" in item],
            "spotify_ids": values(entity, "P2207"),
            "mbids": values(entity, "P4404"),
            "qualifiers_present": any(s.get("qualifiers") for prop in ("P2207", "P4404") for s in claims(entity, prop)),
            "titles": sorted({label["value"] for label in entity.get("labels", {}).values()} |
                             {title["text"] for title in values(entity, "P1476") if isinstance(title, dict)}),
            "performers": [
                sorted({label["value"] for label in names.get(artist["id"], {}).get("labels", {}).values()})
                for artist in values(entity, "P175") if isinstance(artist, dict) and "id" in artist
            ],
            "duration": values(entity, "P2047"),
        }

    print(f"Collected {len(items)} versioned recording items and {len(names)} performer records", flush=True)
    tracks, _ = read_tracks()
    by_id = {track["Recording_ID_stored"]: track for track in tracks.values() if track["Recording_ID_stored"]}
    by_spotify = {}
    for row in crosswalk["rows"]:
        if MBID.fullmatch(row.get("mb", "")):
            by_spotify.setdefault(row["sp"], set()).add((row["item"].rsplit("/", 1)[-1], row["mb"]))
    eligible = set()
    for spotify, pairs in by_spotify.items():
        if spotify not in by_id or len({mbid for _, mbid in pairs}) != 1:
            continue
        for qid, mbid in pairs:
            if mapping_status(by_id[spotify], mbid, items.get(qid, {})) == "EXACT_ID_RECORDING_METADATA_AGREES":
                eligible.add(mbid)
    ids = sorted(eligible | set(PRIOR_CANDIDATES.values()))
    counts, estimates, receipts = {}, {}, {}
    for group in chunks(ids, 25):
        payload, _ = public_json(AB + "count", {"recording_ids": ";".join(group)})
        counts.update({recording: payload.get(recording, {}).get("count", 0) for recording in group})
    result = {"checked_on": checked_on, "crosswalk": crosswalk, "items": items, "counts": counts,
              "estimates": estimates, "response_sha256": receipts, "prior_mbid_candidates": PRIOR_CANDIDATES,
              "eligible_mbid_queries": sorted(eligible)}
    result["musicbrainz"], result["musicbrainz_errors"] = core_recordings(eligible)
    return collect_offsets(result, output)


def collect_offsets(result, output):
    counts, estimates, receipts = result["counts"], result["estimates"], result["response_sha256"]
    prior = set(result["prior_mbid_candidates"].values()) - set(result.get("eligible_mbid_queries", []))
    for mbid in prior:
        for offset in list(estimates.get(mbid, {})):
            if offset != "0":
                del estimates[mbid][offset]
                receipts.pop(f"{mbid}:{offset}", None)
    offsets = [f"{mbid}:{offset}" for mbid, count in sorted(counts.items(), key=lambda item: (item[0] in prior, item[0]))
               for offset in range(min(count, 1) if mbid in prior else count)]
    pending = [key for key in offsets if key not in receipts]
    print(f"{len(counts)} recording IDs; {len(pending)}/{len(offsets)} submission documents pending", flush=True)

    def write_checkpoint():
        temp = output.with_name(output.name + ".tmp")
        temp.write_text(json.dumps(result, ensure_ascii=False, sort_keys=True, indent=2) + "\n")
        temp.replace(output)

    write_checkpoint()
    for position, group in enumerate(chunks(pending, 25), 1):
        payload, checksum = public_json(AB + "low-level", {"recording_ids": ";".join(group), "features": FEATURES})
        for mbid, analyses in payload.items():
            if mbid == "mbid_mapping":
                continue
            for offset, estimate in analyses.items():
                estimates.setdefault(mbid, {})[offset] = estimate
                receipts[f"{mbid}:{offset}"] = checksum
        write_checkpoint()
        if position % 5 == 0:
            print(f"Retrieved {len(receipts)}/{len(offsets)} submission documents", flush=True)
        time.sleep(0.4)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checked-on", required=True)
    parser.add_argument("--output", required=True, type=Path)
    input_type = parser.add_mutually_exclusive_group()
    input_type.add_argument("--crosswalk", type=Path, help="Re-use a locally saved WDQS query result")
    input_type.add_argument("--resume", type=Path, help="Continue a local AcousticBrainz checkpoint")
    args = parser.parse_args()
    if args.resume:
        result = json.loads(args.resume.read_text())
        if result["checked_on"] != args.checked_on:
            parser.error("--checked-on must match the checkpoint")
        result = collect_offsets(result, args.output)
    else:
        crosswalk = json.loads(args.crosswalk.read_text()) if args.crosswalk else get_crosswalk()
        print(f"Wikidata: {crosswalk['queried']} queried, {len(crosswalk['rows'])} links", flush=True)
        result = snapshot(crosswalk, args.checked_on, args.output)
    print(f"{len(result['counts'])} MBIDs, {len(result['response_sha256'])} extraction documents", flush=True)


if __name__ == "__main__":
    main()
