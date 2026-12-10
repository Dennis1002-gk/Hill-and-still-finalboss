"""Audit Work's catalog and re-read held Valence locators without exporting values."""
import argparse
import csv
import hashlib
import json
import subprocess
from collections import Counter, defaultdict
from decimal import Decimal
from pathlib import Path

from feature_completion import SOURCES, normalize, provider_rows


ROOT = Path(__file__).resolve().parents[1]
FIELDS = ROOT / "data/v3/feature_field_evidence.csv"
LOCATORS = ROOT / "docs/results/valence_62_locator_review_2026-12-10.json"
CONFLICTS = ROOT / "docs/results/discovery_conflict_gate_2026-12-10.json"


def runtime_catalog():
    code = """
    global.window = global;
    for (const file of ['data/sounds.js', 'data/listening-catalog.js', 'data/playback-links.js',
      'ai/recommender.js', 'playback.js', 'ai/discovery-v24.js']) require('./' + file);
    const sounds = HSRecommender.normalizeLibrary(SOUNDS);
    const reference = sounds.filter(song => HSDiscovery.referenceEvidence(song, HSPlayback.sourcesFor));
    console.log(JSON.stringify({
      sounds: sounds.map(song => ({id: song.id, valence: song.valence, source: HSPlayback.sourcesFor(song.id)})),
      listening: HS_LISTENING_CATALOG.map(([id]) => ({id, source: HSPlayback.sourcesFor(id)})),
      reference: reference.map(song => song.id)
    }));
    """
    return json.loads(subprocess.check_output(["node", "-e", code], cwd=ROOT, text=True))


def evidence_summary():
    status = defaultdict(Counter)
    rights = Counter()
    track_ids = set()
    keys = set()
    with FIELDS.open(encoding="utf-8", newline="") as source:
        for row in csv.DictReader(source, strict=True):
            track, field = row["HS_ID"], row["field"]
            if (track, field) in keys:
                raise ValueError(f"Duplicate evidence: {track}/{field}")
            keys.add((track, field))
            track_ids.add(track)
            status[field][row["evidence_status"]] += 1
            rights[row["rights_status"]] += 1
    if any(sum(counts.values()) != len(track_ids) for counts in status.values()):
        raise ValueError("Incomplete track-by-field evidence grid")
    return track_ids, dict(status), rights


def catalog_index(rows):
    index = {row["id"]: row for row in rows}
    if len(index) != len(rows):
        raise ValueError("Duplicate runtime IDs")
    return index


def locator_summary(directory, recommendation):
    candidates = json.loads(LOCATORS.read_text(encoding="utf-8"))["rows"]
    # Only index the IDs already stored in the locator report.
    index = defaultdict(set)
    for candidate in candidates:
        track, spotify = candidate["id"], candidate["spotify"]
        song = recommendation[track]
        if song["valence"] is not None or song["source"].get("spotify") != spotify:
            raise ValueError(f"Locator is stale against the active library: {track}")
        index["id", spotify].add(track)
    _, records, _ = provider_rows(directory, index)
    counts = Counter()
    differences = []
    identity_review = []
    for candidate in candidates:
        track, spotify = candidate["id"], candidate["spotify"]
        verified = []
        for locator in candidate["locators"]:
            pointer = locator["source"] + "#" + locator["logical_record"]
            row = records.get((locator["source"], int(locator["logical_record"])))
            if row is None or row.recording_id != spotify or row.source.blob != locator["blob"]:
                raise ValueError(f"Source row or ID changed for {track}/{pointer}")
            state, value = row.fields["audio_valence_proxy"]
            if state != "VALID":
                raise ValueError(f"Source Valence is invalid for {track}/{pointer}")
            verified.append(row)
            counts["locators_reopened"] += 1
        values = [row.fields["audio_valence_proxy"][1] for row in verified]
        if not values:
            raise ValueError(f"No verified values for {track}")
        if max(values) - min(values) > Decimal("0.0005"):
            differences.append(track)
        if not any(normalize(row.title) == normalize(candidate["title"]) and
                   normalize(row.artist) == normalize(candidate["artist"]) for row in verified):
            identity_review.append(track)
        counts["tracks_reopened"] += 1

    return {
        **counts,
        "within_id_valence_difference_gt_0_0005": differences,
        "no_exact_normalized_title_artist_match": identity_review,
        "source_snapshot_sha256": {source.key: source.sha256 for source in SOURCES},
        "rights_held_tracks": len(candidates),
        "interpretation": "Hash and stored recording IDs verified from the original snapshots. Edition, reuse rights and independent affect remain unconfirmed. No values exported or imported.",
    }


def audit(provider_directory):
    catalog = runtime_catalog()
    recommendation = catalog_index(catalog["sounds"])
    listening = catalog_index(catalog["listening"])
    tracks, fields, rights = evidence_summary()
    reference = set(catalog["reference"])
    held = {track["id"] for track in json.loads(CONFLICTS.read_text(encoding="utf-8"))["heldTracks"]}
    if reference & held:
        raise ValueError("Held recordings leaked into the reference pool")
    return {
        "recommendation_rows": len(recommendation),
        "listening_rows": len(listening),
        "recommendation_with_source": sum(bool(row["source"]) for row in recommendation.values()),
        "listening_with_source": sum(bool(row["source"]) for row in listening.values()),
        "recommendation_missing_valence": sum(row["valence"] is None for row in recommendation.values()),
        "reference_eligible": len(reference),
        "conflict_hold": len(held),
        "other_rows_with_valence_outside_reference_and_hold": sum(
            row["valence"] is not None and track not in (reference | held) for track, row in recommendation.items()),
        "listening_ids_without_staging_evidence": sorted(set(listening) - tracks),
        "staging_ids_without_listening_entry": sorted(tracks - set(listening)),
        "evidence_tracks": len(tracks),
        "evidence_status_by_field": fields,
        "evidence_rights_counts": rights,
        "valence_locator_check": locator_summary(provider_directory, recommendation),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("provider_directory", type=Path, help="Directory containing the five pinned legacy CSV snapshots")
    args = parser.parse_args()
    print(json.dumps(audit(args.provider_directory), indent=2, ensure_ascii=False))
