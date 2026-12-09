"""Evaluate open-source recording links without importing annotations from similar titles."""

import csv
import hashlib
import io
import re
from collections import Counter, defaultdict
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from pathlib import Path
from zipfile import ZipFile

from .feature_completion import ACOUSTIC_FIELDS, EDITION, album_edition, join, known, normalize
from .fetch_feature_open_sources import MBID

WIKIDATA_TRACK_TYPES = {"Q7302866", "Q55850593", "Q55850643"}
WIKIDATA_UNIT_SECOND = "Q11574"
OPEN_RIGHTS = "CC0_TECHNICAL_DATA_ONLY"
KEY_NOTES = {
    "C": 0, "C#": 1, "DB": 1, "D": 2, "D#": 3, "EB": 3, "E": 4, "F": 5,
    "F#": 6, "GB": 6, "G": 7, "G#": 8, "AB": 8, "A": 9, "A#": 10, "BB": 10, "B": 11,
}
FEATURE_CATEGORIES = ACOUSTIC_FIELDS | {
    "wikidata_recording_duration_ms": "ms (Wikidata duration converted from seconds)",
    "musicbrainz_recording_duration_ms": "ms (MusicBrainz core recording length)",
    "wikidata_vocal_track_claim": "community recording type claim",
}
OPEN_ARCHIVES = {
    "metadata.zip": "3d1d5ab42e852803a770f2cfbd685c6b464e1ebe76f26b0e10954597902b90f8",
    "DEAM_Annotations.zip": "809b0feb4ba6196c1eda9b2b7b33b892b11fa71457cfceb0d47e832ed1a5f15f",
    "jamendo.tsv": "bb1efa2876536cbe1a8b67db5dda15249ca144f0cff69e481b638803cbdc9aca",
}


def number(raw):
    if not isinstance(raw, (str, int, float, Decimal)) or isinstance(raw, bool):
        return None
    try:
        parsed = Decimal(str(raw))
        return parsed if parsed.is_finite() else None
    except InvalidOperation:
        return None


def milliseconds(seconds):
    value = number(seconds)
    if value is None or value <= 0:
        return None
    return int((value * 1000).to_integral_value(rounding=ROUND_HALF_UP))


def duration_agrees(ms, anchors):
    return bool(ms and anchors and all(abs(ms - other) <= max(3000, other // 100) for other in anchors))


def durations(entity):
    values = set()
    for quantity in entity.get("duration", []):
        if isinstance(quantity, dict) and quantity.get("unit", "").rsplit("/", 1)[-1] == WIKIDATA_UNIT_SECOND:
            value = milliseconds(quantity.get("amount"))
            if value is not None:
                values.add(value)
    return values


def matches_names(names, expected):
    normalized = normalize(expected)
    return bool(normalized and any(normalize(n) == normalized for n in names if isinstance(n, str)))


def performer_matches(performers, artist):
    if len(performers) == 1 and matches_names(performers[0], artist):
        return True
    pieces = re.split(r"\s+(?:feat(?:uring)?\.?|ft\.?)\s+", artist, flags=re.I)
    if len(pieces) != len(performers) or len(pieces) < 2:
        return False
    matching = [{i for i, names in enumerate(performers) if matches_names(names, piece)} for piece in pieces]
    return all(len(ids) == 1 for ids in matching) and len(set.union(*matching)) == len(pieces)


def mapping_status(track, recording_id, item):
    if not item or not item.get("revision"):
        return "WIKIDATA_ENTITY_UNAVAILABLE"
    if not (WIKIDATA_TRACK_TYPES & set(item.get("types", []))):
        return "WIKIDATA_ITEM_NOT_SPECIFIC_RECORDING"
    if (set(item.get("spotify_ids", [])) != {track["Recording_ID_stored"]} or
        set(item.get("mbids", [])) != {recording_id} or item.get("qualifiers_present")):
        return "WIKIDATA_EDITION_OR_ID_AMBIGUOUS"
    if not matches_names(item.get("titles", []), track["Title"]):
        return "WIKIDATA_TITLE_REVIEW"
    if not performer_matches(item.get("performers", []), track["Artist"]):
        return "WIKIDATA_PERFORMER_REVIEW"
    return "EXACT_ID_RECORDING_METADATA_AGREES"


def as_list(one_or_many):
    return one_or_many if isinstance(one_or_many, list) else [one_or_many]


def analyze_submission(track, estimate, anchors, albums):
    meta = estimate.get("metadata", {})
    tags = meta.get("tags", {})
    props = meta.get("audio_properties", {})
    duration = milliseconds(props.get("length"))
    if not matches_names(as_list(tags.get("title")), track["Title"]):
        return "SUBMISSION_TITLE_UNCONFIRMED", {}
    artist_names = sorted({name for name in as_list(tags.get("artist")) + as_list(tags.get("artists"))
                           if isinstance(name, str)})
    if not matches_names(artist_names, track["Artist"]) and not performer_matches(
            [[name] for name in artist_names if isinstance(name, str)], track["Artist"]):
        return "SUBMISSION_ARTIST_UNCONFIRMED", {}
    for album in as_list(tags.get("album")):
        if isinstance(album, str) and albums and any(
            normalize(album) != normalize(other) and (album_edition(album) or album_edition(other))
            for other in albums
        ):
            return "SUBMISSION_ALBUM_EDITION_REVIEW", {}
    if not duration_agrees(duration, anchors):
        return "SUBMISSION_DURATION_UNCONFIRMED_OR_DIFFERS", {}
    rhythm, tonal = estimate.get("rhythm", {}), estimate.get("tonal", {})
    key = str(tonal.get("key_key", "")).replace("♯", "#").replace("♭", "b").upper()
    bpm, dfa = number(rhythm.get("bpm")), number(rhythm.get("danceability"))
    values = {
        "ab_tempo_bpm": bpm if bpm is not None and bpm > 0 else None,
        "ab_danceability_dfa": dfa if dfa is not None and dfa >= 0 else None,
        "ab_duration_ms": duration,
        "ab_key_pitch_class": KEY_NOTES.get(key),
        "ab_mode": {"minor": 0, "major": 1}.get(str(tonal.get("key_scale", "")).casefold()),
        "ab_replay_gain_db": number(props.get("replay_gain")),
    }
    return "OPEN_MATCHED_TECHNICAL_SUBMISSION", {field: value for field, value in values.items() if value is not None}


def snapshot_index(snapshot):
    if not snapshot:
        return None
    indexed = defaultdict(set)
    for item in snapshot["crosswalk"]["rows"]:
        indexed[item["sp"]].add((item["item"].rsplit("/", 1)[-1], item.get("mb", "")))
    return snapshot | {"by_spotify": indexed}


def make_receipt(hs, qid, mbid, revision, checked_on, status, *, offset="", estimate=None, checksum="", values=None):
    source_url = f"https://www.wikidata.org/w/index.php?title={qid}&oldid={revision}" if qid and revision else (
        f"https://www.wikidata.org/wiki/{qid}" if qid else "")
    mb_url = f"https://musicbrainz.org/recording/{mbid}" if mbid else ""
    ab_url = f"https://acousticbrainz.org/api/v1/{mbid}/low-level?n={offset}" if offset != "" else ""
    extractor = (estimate or {}).get("metadata", {}).get("version", {})
    return {
        "HS_ID": hs, "open_status": status, "wikidata_item": qid, "wikidata_revision": revision or "",
        "musicbrainz_recording_id": mbid, "acousticbrainz_offset": offset, "checked_on": checked_on,
        "wikidata_source": source_url, "musicbrainz_source": mb_url, "acousticbrainz_source": ab_url,
        "response_sha256": checksum, "extractor": extractor.get("extractor", ""),
        "essentia": extractor.get("essentia", ""), "rights_status": OPEN_RIGHTS,
        **{field: (values or {}).get(field, "") for field in FEATURE_CATEGORIES},
    }


def musicbrainz_duration(track, mbid, record, anchors):
    if not record:
        return "MUSICBRAINZ_CORE_RECORDING_NOT_RETRIEVED", None
    credit = "".join((member.get("name") or member.get("artist", {}).get("name", "")) + member.get("joinphrase", "")
                     for member in record["artist_credit"] if isinstance(member, dict))
    if (record.get("id") != mbid or not matches_names([record.get("title")], track["Title"])
            or not matches_names([credit], track["Artist"])
            or (EDITION.search(normalize(record["disambiguation"]))
                and normalize(record["disambiguation"]) not in normalize(track["Title"]))):
        return "MUSICBRAINZ_IDENTITY_OR_EDITION_REVIEW", None
    length = record["length"]
    if (not isinstance(length, int) or isinstance(length, bool) or length <= 0
            or (anchors and not duration_agrees(length, anchors))):
        return "MUSICBRAINZ_LENGTH_UNCONFIRMED_OR_DIFFERS", None
    return "OPEN_MUSICBRAINZ_DURATION", length


def open_fields(track, exact, snapshot):
    hs = track["HS_ID"]
    checks, measures = [], defaultdict(list)
    checked_on = snapshot["checked_on"] if snapshot else ""
    if snapshot:
        linked = snapshot["by_spotify"].get(track["Recording_ID_stored"], set())
        mbids = {mbid for _, mbid in linked if MBID.fullmatch(mbid)}
        historical_durations = {int(record.fields["duration_ms"][1]) for record in exact
                                if record.fields.get("duration_ms", (None,))[0] == "VALID"}
        albums = {record.album for record in exact if known(record.album)}
        if known(track["Catalog_album"]):
            albums.add(track["Catalog_album"])
        for qid, mbid in sorted(linked):
            item = snapshot["items"].get(qid, {})
            revision = item.get("revision")
            if not mbid:
                status = "WIKIDATA_NO_RECORDING_ID"
            elif len(mbids) > 1:
                status = "MULTIPLE_RECORDING_IDS_HELD"
            else:
                status = mapping_status(track, mbid, item)
            checks.append(make_receipt(hs, qid, mbid, revision, checked_on, status))
            if status != "EXACT_ID_RECORDING_METADATA_AGREES":
                continue
            duration = durations(item)
            valid_duration = len(duration) == 1 and (
                not historical_durations or duration_agrees(next(iter(duration)), historical_durations)
            )
            anchors = historical_durations | (duration if valid_duration else set())
            if valid_duration:
                value = next(iter(duration))
                measures["wikidata_recording_duration_ms"].append((f"{qid}@{revision}:P2047", value))
                checks.append(make_receipt(hs, qid, mbid, revision, checked_on, "OPEN_WIKIDATA_DURATION",
                                           values={"wikidata_recording_duration_ms": value}))
            if "Q55850593" in item.get("types", []):
                claim = "WIKIDATA_TRACK_WITH_VOCALS"
                measures["wikidata_vocal_track_claim"].append((f"{qid}@{revision}:P31", claim))
                checks.append(make_receipt(hs, qid, mbid, revision, checked_on, "OPEN_WIKIDATA_VOCAL_TRACK_CLAIM",
                                           values={"wikidata_vocal_track_claim": claim}))
            mb_record = snapshot.get("musicbrainz", {}).get(mbid, {})
            mb_status, mb_length = musicbrainz_duration(track, mbid, mb_record, anchors)
            if mb_length is not None:
                anchors.add(mb_length)
                measures["musicbrainz_recording_duration_ms"].append((f"musicbrainz:{mbid}", mb_length))
            mb_values = {"musicbrainz_recording_duration_ms": mb_length} if mb_length is not None else None
            mb_receipt = make_receipt(hs, qid, mbid, revision, checked_on, mb_status,
                                      checksum=mb_record.get("sha256", ""), values=mb_values)
            if mb_record and mb_record.get("url"):
                mb_receipt["musicbrainz_source"] = mb_record["url"]
            checks.append(mb_receipt)
            estimates = snapshot["estimates"].get(mbid, {})
            complete = len(estimates) == snapshot["counts"].get(mbid, -1)
            if not estimates:
                state = "NO_ACOUSTICBRAINZ_SUBMISSION" if complete else "ACOUSTICBRAINZ_SUBMISSION_INCOMPLETE"
                checks.append(make_receipt(hs, qid, mbid, revision, checked_on, state))
            for offset, estimate in sorted(estimates.items(), key=lambda pair: int(pair[0])):
                status, values = analyze_submission(track, estimate, anchors, albums)
                tags = estimate.get("metadata", {}).get("tags", {})
                tagged_ids = {value.lower() for value in as_list(tags.get("musicbrainz_recordingid"))
                              if isinstance(value, str) and MBID.fullmatch(value.lower())}
                if tagged_ids and tagged_ids != {mbid}:
                    status, values = "SUBMISSION_RECORDING_ID_CONFLICT", {}
                if not complete:
                    status, values = "ACOUSTICBRAINZ_SUBMISSION_INCOMPLETE", {}
                checks.append(make_receipt(
                    hs, qid, mbid, revision, checked_on, status, offset=offset, estimate=estimate,
                    checksum=snapshot["response_sha256"].get(f"{mbid}:{offset}", ""), values=values))
                for field, value in values.items():
                    measures[field].append((f"{mbid}:{offset}", value))
        prior_id = snapshot.get("prior_mbid_candidates", {}).get(hs)
        if prior_id and prior_id not in mbids:
            sampled_offsets = snapshot["estimates"].get(prior_id, {})
            if not sampled_offsets:
                checks.append(make_receipt(hs, "", prior_id, "", checked_on,
                                           "PRIOR_UNVERIFIED_RECORDING_NO_SUBMISSION"))
            for offset, estimate in sorted(sampled_offsets.items()):
                checks.append(make_receipt(
                    hs, "", prior_id, "", checked_on, "PRIOR_UNVERIFIED_RECORDING_VALUES_HELD",
                    offset=offset, estimate=estimate,
                    checksum=snapshot["response_sha256"].get(f"{prior_id}:{offset}", "")))

    if not checks:
        status = "NO_EXACT_RECORDING_CROSSWALK" if snapshot else "OPEN_SOURCES_NOT_PROVIDED"
        checks.append(make_receipt(hs, "", "", "", checked_on, status))

    rows = []
    for field, unit in FEATURE_CATEGORIES.items():
        evidence = measures[field]
        distinct = {value for _, value in evidence}
        agreement = ("OPEN_OBSERVATIONS_DISAGREE" if len(distinct) > 1 else
                     "MULTIPLE_OPEN_OBSERVATIONS_AGREE" if len(evidence) > 1 else
                     "ONE_OPEN_OBSERVATION" if evidence else "")
        rows.append({
            "HS_ID": hs, "field": field, "unit": unit, "before_candidate": "NO",
            "evidence_status": "OPEN_VALUE" if len(distinct) == 1 else (
                "OPEN_CONFLICT_REVIEW" if distinct else "NOT_ESTABLISHED"),
            "releasable_value": next(iter(distinct)) if len(distinct) == 1 else "",
            "method": ("wikidata_structured_recording" if field.startswith("wikidata") else
                       "musicbrainz_core_recording" if field.startswith("musicbrainz") else "acousticbrainz_essentia"),
            "confidence": "OPEN_SOURCE_METADATA_OR_EXTRACTOR_ONLY" if evidence else "NONE",
            "source_agreement": agreement, "staging_comparison": "",
            "exact_source_rows": join(pointer for pointer, _ in evidence),
            "other_source_rows": "", "rights_status": OPEN_RIGHTS,
        })
    return checks, rows


def deam_metadata(archive):
    mapping = {
        "metadata/metadata_2013.csv": ("song_id", "Song title", "Artist"),
        "metadata/metadata_2014.csv": ("Id", "Track", "Artist"),
        "metadata/metadata_2015.csv": ("id", "title", "artist"),
    }
    rows = []
    for path, (id_key, title_key, artist_key) in mapping.items():
        with archive.open(path) as raw, io.TextIOWrapper(raw, encoding="utf-8-sig", errors="replace", newline="") as text:
            reader = csv.reader(text, strict=True)
            headers = next(reader)
            columns = [headers.index(key) for key in (id_key, title_key, artist_key)]
            for row in reader:
                # The 2014 export appends a variable number of comma-delimited folksonomy tags.
                if len(row) <= max(columns) or not row[columns[0]].strip().isdigit():
                    raise ValueError(f"Invalid DEAM metadata at {path}:{reader.line_num}")
                rows.append(tuple(row[i].strip() for i in columns))
    return rows


def annotation_stats(archive):
    averaged, counts = set(), Counter()
    for path in archive.namelist():
        if "/song_level/" not in path or not path.endswith(".csv"):
            continue
        with archive.open(path) as raw, io.TextIOWrapper(raw, encoding="utf-8-sig", newline="") as text:
            reader = csv.DictReader(text, skipinitialspace=True, strict=True)
            for row in reader:
                if "/annotations averaged per song/" in path:
                    averaged.add(row["song_id"])
                else:
                    # Only aggregate counts by song. Never copy rater identifiers.
                    counts[row["SongId"]] += 1
    return averaged, counts


def inspect_open_archives(directory: Path, tracks):
    for name, expected in OPEN_ARCHIVES.items():
        with (directory / name).open("rb") as file:
            if hashlib.file_digest(file, "sha256").hexdigest() != expected:
                raise ValueError(f"Unpinned archive or metadata: {name}")
    with ZipFile(directory / "metadata.zip") as file:
        metadata = deam_metadata(file)
    with ZipFile(directory / "DEAM_Annotations.zip") as file:
        annotated, raters = annotation_stats(file)

    by_name = defaultdict(set)
    for hs, track in tracks.items():
        by_name[normalize(track["Title"]), normalize(track["Artist"])].add(hs)
    deam_names = {hs for _, title, artist in metadata for hs in by_name.get((normalize(title), normalize(artist)), ())}
    jamendo_names, jamendo_count = set(), 0
    jamendo_ragged_lines = []
    with (directory / "jamendo.tsv").open(encoding="utf-8", newline="") as file:
        rows = csv.reader(file, delimiter="\t", quoting=csv.QUOTE_NONE, strict=True)
        columns = next(rows)
        title, artist = columns.index("TRACK_NAME"), columns.index("ARTIST_NAME")
        for row in rows:
            if len(row) != len(columns):
                jamendo_ragged_lines.append(rows.line_num)
                continue
            jamendo_count += 1
            jamendo_names.update(by_name.get((normalize(row[title]), normalize(row[artist])), ()))
    return {
        "deam_metadata_unique_ids": len({identity for identity, _, _ in metadata}),
        "deam_static_annotation_ids": len(annotated),
        "deam_static_rater_counts_available": len(raters),
        "deam_static_raters_min": min(raters.values()) if raters else None,
        "deam_static_raters_max": max(raters.values()) if raters else None,
        "deam_name_only_matches": sorted(deam_names),
        "deam_verified_catalog_recordings_and_segments": 0,
        "jamendo_metadata_rows": jamendo_count,
        "jamendo_ragged_lines": jamendo_ragged_lines,
        "jamendo_name_only_matches": sorted(jamendo_names),
        "jamendo_verified_catalog_recording_ids": 0,
    }
