"""Audit pinned V3 source pointers and publish only rights-cleared feature evidence."""

import argparse
import csv
import hashlib
import json
import re
import unicodedata
from collections import Counter, defaultdict
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
V3 = ROOT / "data/v3"
SPOTIFY_ID = re.compile(r"[A-Za-z0-9]{22}")
EDITION = re.compile(
    r"\b(?:live|unplugged|acoustic|remix|rework|remaster(?:ed)?|edit|demo|"
    r"cover|instrumental|karaoke|extended|re recorded|re recorded version|taylor s version|"
    r"sped up|slowed|mono|stereo|version|alternate|radio mix)\b"
)
MISSING = {"", "na", "n/a", "nan", "null", "unknown", "none"}
HELD_RIGHTS = "SPOTIFY_DERIVED_REUSE_UNCONFIRMED"
DEAM_LICENSE = "CC_BY_NC_DATASET_HOLD_NO_RECORDING_LINK"

# Field, schema unit, staging availability column, validation rule.
PROVIDER_FIELDS = {
    "tempo_bpm": ("BPM", "BPM_candidate", "positive"),
    "energy_raw": ("0–1", "Energy_0_1_candidate", "ratio"),
    "audio_valence_proxy": ("0–1", "Valence_source_candidate", "ratio"),
    "loudness_db": ("dB", "Loudness_dB_candidate", "decimal"),
    "danceability": ("0–1", "Danceability_candidate", "ratio"),
    "acousticness": ("0–1", "Acousticness_candidate", "ratio"),
    "instrumentalness": ("0–1", "Instrumentalness_candidate", "ratio"),
    "speechiness": ("0–1", "Speechiness_candidate", "ratio"),
    "liveness": ("0–1", "Liveness_candidate", "ratio"),
    "duration_ms": ("ms", "Duration_ms_candidate", "duration"),
    "key_pitch_class": ("integer 0–11; C=0", "Key_candidate", "key"),
    "mode": ("0=minor; 1=major", "Mode_candidate", "mode"),
    "time_signature": ("source integer, beats per bar", "Time_signature_candidate", "meter"),
    "popularity_historical": ("integer 0–100", "Popularity_historical", "popularity"),
    "explicit_flag": ("boolean", "Explicit_status_candidate", "boolean"),
}
LOCAL_FIELDS = {
    "legacy_energy_bin": ("integer 1–5", "Energy_1_5_candidate", "legacy ordinal"),
    "catalog_country": ("catalog text", "Country", "inherited country label"),
    "catalog_genre": ("catalog text", "Genre_candidate", "inherited genre"),
    "catalog_subgenre": ("catalog text", "Subgenre_candidate", "inherited subgenre"),
    "perceived_arousal": ("source-specific annotation scale", "Arousal_annotated", "perceived"),
    "perceived_valence": ("source-specific annotation scale", "", "perceived"),
    "felt_arousal": ("participant scale", "", "participant-specific"),
    "felt_valence": ("participant scale", "", "participant-specific"),
    "vocal_presence": ("reviewed categorical", "Vocal_verified", "manual or permitted evidence"),
    "lyrical_content": ("reviewed categorical", "", "manual review"),
    "content_suitability": ("age-appropriate review", "", "review gate"),
    "popularity_current": ("provider- and date-specific", "", "not collected"),
    "mood_heuristic": ("catalog categorical", "Mood_heuristic", "heuristic"),
    "goal_hypothesis": ("catalog categorical", "Goal_hypothesis", "unvalidated hypothesis"),
    "familiarity": ("participant scale", "", "participant-specific"),
    "personal_response": ("participant scale", "", "participant-specific"),
}
FIELD_COLUMNS = {
    "tempo_bpm": "tempo", "energy_raw": "energy", "audio_valence_proxy": "valence",
    "loudness_db": "loudness", "duration_ms": "duration_ms", "key_pitch_class": "key",
    "popularity_historical": "popularity", "explicit_flag": "explicit",
}
ACOUSTIC_FIELDS = {
    "ab_tempo_bpm": "BPM",
    "ab_danceability_dfa": "Essentia DFA score (typically 0–3)",
    "ab_duration_ms": "ms (submitted file)",
    "ab_key_pitch_class": "integer 0–11; C=0",
    "ab_mode": "0=minor; 1=major",
    "ab_replay_gain_db": "dB replay gain",
}
TRACK_FIELDS = ("HS_ID", "Catalog", "Title", "Artist")


@dataclass(frozen=True)
class Source:
    key: str
    repo: str
    path: str
    rev: str
    blob: str
    sha256: str
    id_column: str
    title_column: str
    artist_column: str
    album_column: str
    genre_column: str = ""
    popularity_column: str = "popularity"


SOURCES = (
    Source("sp", "idoyell/spotify-audio-features-eda", "dataset.csv",
           "7f30456404a1a8e9f5f5319874f5fe30f00417f4", "623114a306a820ed68a77be900643aa1f10764f8",
           "b202fa49909b2d5cef71a04b1d21243cfeb36414535f2ca9272aa646721177bd",
           "track_id", "track_name", "artists", "album_name", "track_genre"),
    Source("tidy", "rfordatascience/tidytuesday", "data/2020/2020-01-21/spotify_songs.csv",
           "0880eb1f0ce5cbf229bead72c4e17dd19cfd1eb3", "ee61502c75c7e9a3c68ecf689a9604c834d02139",
           "9902920cfe4940f0914ebb6716801a42f7f19ac88fbd6693eaae7e2822b16845",
           "track_id", "track_name", "track_artist", "track_album_name", "playlist_genre", "track_popularity"),
    Source("vn", "KamDaXay/vietnam-music-data", "Data (1).csv",
           "afb089ff3d71ffa23d62b5c92000268747afe513", "d21b83930ed82d768dc83be69a42e47f44dece2d",
           "ab360c00f64de2304cc2361a2522606ff40ee7bdee1aca3042d746dcda430aeb",
           "id", "track_name", "artist_name", "album", "artist_genres", "track_pop"),
    Source("music", "CANDRA2006/Music-Mood-Classifier", "data/raw/spotify_music.csv",
           "1e1b9c1f45ec827f2f5d2b13266ef2a62af95f3a", "20af34a9382b4206874151a8390c1b3956d0b869",
           "f9135ea1ed2e6afce3d506662ea457864341f38a20065354d9455c014953fa24",
           "track_id", "track_name", "track_artist", "track_album_name", "playlist_genre", "track_popularity"),
    Source("sy", "connoraking/Spotify-YouTube-Multiavariate-Analysis", "Spotify_Youtube.csv",
           "a8657f74d5189955cff3ef662cd3231e26ee58b1", "f24bb98a5d194dee3e3830bf4284f97c35046ab3",
           "a08bda951ec1c62a2fbaeb5547141ba23dd7b16347f0e83bd043b1ba9cf168cd",
           "Uri", "Track", "Artist", "Album"),
)


@dataclass(frozen=True)
class SourceRow:
    source: Source
    number: int
    recording_id: str
    title: str
    artist: str
    album: str
    fields: dict
    genre_present: bool

    @property
    def pointer(self):
        return f"{self.source.key}#{self.number}"


def normalize(value):
    value = unicodedata.normalize("NFKC", value).casefold()
    return " ".join("".join(ch if unicodedata.category(ch)[0] in "LNM" else " " for ch in value).split())


def title_base(title):
    base = unicodedata.normalize("NFKC", title).strip()
    while True:
        suffix = re.search(r"\s*(?:[\[(]([^\[\]()]+)[\])]|\s[-–—]\s(.+))$", base)
        if not suffix or not EDITION.search(normalize(suffix[1] or suffix[2])):
            return normalize(base)
        trimmed = base[:suffix.start()].strip()
        if not trimmed:
            return normalize(base)
        base = trimmed


def album_edition(title):
    normal = normalize(title)
    if normal.startswith(("live at ", "live in ", "live from ", "mtv unplugged ")):
        return normal
    if title_base(title) != normal:
        return normal
    return ""


def known(value):
    return value.strip().casefold() not in MISSING


def validated_value(raw, rule):
    clean = raw.strip().casefold()
    if clean in MISSING:
        return "UNKNOWN", None
    if rule == "boolean":
        return ("VALID", clean) if clean in {"true", "false"} else ("INVALID", None)
    try:
        value = Decimal(clean)
    except InvalidOperation:
        return "INVALID", None
    if not value.is_finite():
        return "INVALID", None
    if rule == "key" and value == -1:
        return "UNKNOWN", None
    if rule == "meter" and value == 0:
        return "UNKNOWN", None
    if rule == "decimal":
        return "VALID", value
    if rule == "ratio":
        valid = 0 <= value <= 1
    elif rule == "positive":
        valid = value > 0
    else:
        low, high = {
            "duration": (1, None), "key": (0, 11), "mode": (0, 1),
            "meter": (3, 7), "popularity": (0, 100),
        }[rule]
        valid = value == value.to_integral_value() and low <= value and (high is None or value <= high)
    return ("VALID", value) if valid else ("INVALID", None)


def csv_records(path, delimiter=",", quoting=csv.QUOTE_MINIMAL):
    with path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file, delimiter=delimiter, quoting=quoting, strict=True)
        header = reader.fieldnames or []
        if len(set(header)) != len(header):
            raise ValueError(f"{path.name}: duplicate headers")
        for number, row in enumerate(reader, 1):
            if None in row or None in row.values():
                raise ValueError(f"{path.name}: wrong column count at logical record {number}")
            yield number, row


def read_tracks():
    tracks = {row["HS_ID"]: row for _, row in csv_records(V3 / "feature_staging_1516.csv")}
    legacy = {row["ID"]: row for _, row in csv_records(V3 / "library_clean_audit.csv")}
    staged_path = ROOT / "research/HILL_AND_STILL_genre_balance_additions.csv"
    staged = {row["ID"]: row for _, row in csv_records(staged_path)}
    if len(legacy) != 1040 or len(staged) != 476 or set(legacy) & set(staged) or set(tracks) != set(legacy) | set(staged):
        raise ValueError("Expected the complete 1,040/476 catalog without overlaps")
    originals = legacy | staged
    for hs, track in tracks.items():
        original = originals[hs]
        group, field = ("legacy", "Source_track_id") if hs in legacy else ("staged", "Spotify_Track_ID")
        if (track["Catalog"], track["Title"], track["Artist"], track["Recording_ID_stored"]) != (
                group, original["Title"], original["Artist"], original[field]):
            raise ValueError(f"Staging/catalog identity discrepancy: {hs}")
        track["Catalog_album"] = original.get("Album", "")
    earlier = defaultdict(set)
    for path, field in (
        (V3 / "source_match_manifest.csv", "Candidate_source_ids"),
        (V3 / "expanded_153_review.csv", "Candidate_ids"),
        (V3 / "expanded_spotify_candidates.csv", "Candidate_source_ids"),
    ):
        for _, row in csv_records(path):
            earlier[row["HS_ID"]].update(i for i in row[field].split(";") if SPOTIFY_ID.fullmatch(i))
    for hs, track in tracks.items():
        earlier[hs].update(i for i in track["Source_ID_candidates"].split(";") if SPOTIFY_ID.fullmatch(i))
    return tracks, earlier


def index_tracks(tracks, earlier):
    index = defaultdict(set)
    for hs, track in tracks.items():
        index["name", normalize(track["Title"]), normalize(track["Artist"])].add(hs)
        index["base", title_base(track["Title"]), normalize(track["Artist"])].add(hs)
        identifiers = earlier[hs] | {track["Recording_ID_stored"]}
        for identifier in filter(None, identifiers):
            index["id", identifier].add(hs)
    return index


def provider_rows(directory, index):
    matched = defaultdict(list)
    references = {}
    stats = {}
    for source in SOURCES:
        path = directory / (source.key + ".csv")
        with path.open("rb") as file:
            checksum = hashlib.file_digest(file, "sha256").hexdigest()
        if checksum != source.sha256:
            raise ValueError(f"{source.key}: SHA-256 mismatch ({checksum})")
        counts = Counter()
        for number, row in csv_records(path):
            counts["logical_records"] += 1
            recording_id = row[source.id_column].removeprefix("spotify:track:").strip()
            valid_id = bool(SPOTIFY_ID.fullmatch(recording_id))
            if not valid_id:
                counts["missing_or_invalid_id"] += 1
            title, artist = row[source.title_column].strip(), row[source.artist_column].strip()
            names = normalize(title), normalize(artist)
            if not all(names):
                counts["missing_title_or_artist"] += 1
            keys = set(index.get(("id", recording_id), ())) if valid_id else set()
            if all(names):
                keys.update(index.get(("name", *names), ()))
                keys.update(index.get(("base", title_base(title), names[1]), ()))
            if not keys:
                continue
            fields = {}
            for field, (_, _, rule) in PROVIDER_FIELDS.items():
                column = source.popularity_column if field == "popularity_historical" else FIELD_COLUMNS.get(field, field)
                if source.key == "sy":
                    column = column.capitalize()
                if column in row:
                    fields[field] = validated_value(row[column], rule)
            record = SourceRow(source, number, recording_id if valid_id else "", title, artist,
                               row[source.album_column].strip(), fields, known(row.get(source.genre_column, "")))
            references[source.key, number] = record
            for hs in keys:
                matched[hs].append(record)
        stats[source.key] = dict(counts)
    return matched, references, stats


def match_basis(track, record):
    artist_match = normalize(track["Artist"]) == normalize(record.artist)
    title_match = normalize(track["Title"]) == normalize(record.title)
    same_base = title_base(track["Title"]) == title_base(record.title)
    catalog_album = track["Catalog_album"]
    different_album_editions = (known(catalog_album) and known(record.album)
                                and normalize(catalog_album) != normalize(record.album)
                                and bool(album_edition(catalog_album) or album_edition(record.album)))
    edition_conflict = (artist_match and same_base and not title_match) or different_album_editions
    exact_id = bool(track["Recording_ID_stored"] and track["Recording_ID_stored"] == record.recording_id)
    if exact_id:
        return "EXACT_ID_TITLE_ARTIST" if artist_match and title_match and not edition_conflict else "EXACT_ID_IDENTITY_CONFLICT"
    if edition_conflict:
        return "EDITION_ALTERNATIVE"
    if artist_match and title_match and record.recording_id:
        return "OTHER_ID_TITLE_ARTIST" if track["Recording_ID_stored"] else "TITLE_ARTIST_CANDIDATE"
    return "PRIOR_POINTER_IDENTITY_UNCONFIRMED"


def field_agreement(field, evidence):
    values = [value for _, value in evidence]
    if not values:
        return "NO_VALID_EXACT_EVIDENCE"
    if len(values) == 1:
        return "ONE_EXACT_OBSERVATION"
    if isinstance(values[0], str):
        agree = len(set(values)) == 1
    else:
        tolerance = Decimal("0.001") if field == "tempo_bpm" else Decimal("0.000001")
        if PROVIDER_FIELDS[field][2] in {"duration", "key", "mode", "meter", "popularity"}:
            tolerance = Decimal(0)
        agree = max(values) - min(values) <= tolerance
    if not agree:
        return "SNAPSHOT_VARIATION" if field == "popularity_historical" else "EXACT_VALUES_DISAGREE"
    return "AGREE_ACROSS_SNAPSHOTS" if len({source for source, _ in evidence}) > 1 else "REPEATED_IN_ONE_SNAPSHOT"


def compare_staging(track, field, exact_fields):
    if field == "legacy_energy_bin":
        raw = track["Energy_1_5_candidate"]
        try:
            baseline = Decimal(raw)
        except InvalidOperation:
            return "NO_VALID_STAGING_VALUE"
        if not baseline.is_finite() or baseline != baseline.to_integral_value() or not 1 <= baseline <= 5:
            return "NO_VALID_STAGING_VALUE"
        field = "energy_raw"
        observations = [min(5, 1 + int(value * 5)) for _, value in exact_fields.get(field, [])]
        tolerance = Decimal(0)
    else:
        _, column, rule = PROVIDER_FIELDS[field]
        validity, baseline = validated_value(track[column], rule)
        if validity != "VALID":
            return "NO_VALID_STAGING_VALUE"
        observations = [value for _, value in exact_fields.get(field, [])]
        tolerance = (Decimal(0) if rule in {"duration", "key", "mode", "meter", "popularity", "boolean"}
                     else Decimal("0.001") if field == "tempo_bpm" else Decimal("0.000001"))
        if track["Catalog"] == "legacy" and field == "tempo_bpm":
            observations = [value.to_integral_value(rounding=ROUND_HALF_UP) for value in observations]
            tolerance = Decimal(0)
        if track["Catalog"] == "legacy" and field == "audio_valence_proxy":
            tolerance = Decimal("0.0051")
    if not observations:
        return "NO_EXACT_SOURCE_COMPARISON"
    agrees = [value == baseline if isinstance(value, str) else abs(value - baseline) <= tolerance
              for value in observations]
    if all(agrees):
        return "STAGING_AGREES_WITH_ALL_EXACT_OBSERVATIONS"
    if field == "popularity_historical":
        return "STAGING_SNAPSHOT_VARIATION"
    return "STAGING_DISAGREES_WITH_EXACT_OBSERVATION"


def join(values):
    return ";".join(sorted(set(values)))


def write_csv(path, rows):
    first, *rest = rows
    with path.open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=first.keys(), lineterminator="\n")
        writer.writeheader()
        writer.writerow(first)
        writer.writerows(rest)


def verify_old_locators(references, tracks):
    comparisons = {}
    counts = Counter()
    for _, row in csv_records(V3 / "feature_source_locator_batch01.csv"):
        marker = row["HS_ID"], row["Source_key"], int(row["Logical_record"])
        record = references.get(marker[1:])
        state = "ROW_NOT_REPRODUCED"
        if record and record.recording_id == row["Recording_ID"] and record.source.blob == row["Source_blob"]:
            state = "ROW_AND_ID_REPRODUCED"
            if track_basis_is_different(row["Match_basis"], match_basis(tracks[marker[0]], record)):
                state = "ROW_REPRODUCED_MATCH_REVIEW"
        comparisons[marker] = state
        counts[state] += 1
    return comparisons, counts


def track_basis_is_different(prior, actual):
    return (prior == "EXACT_STORED_ID_TITLE_ARTIST") != (actual == "EXACT_ID_TITLE_ARTIST")


def inspect_track(track, records, previous):
    hs = track["HS_ID"]
    bases = [(record, match_basis(track, record)) for record in records]
    exact = [record for record, basis in bases if basis == "EXACT_ID_TITLE_ARTIST"]
    identity_conflict = any(basis == "EXACT_ID_IDENTITY_CONFLICT" for _, basis in bases)
    alternatives = {record.recording_id for record, basis in bases if record.recording_id and basis in {
        "TITLE_ARTIST_CANDIDATE", "OTHER_ID_TITLE_ARTIST", "EDITION_ALTERNATIVE"}}
    if identity_conflict:
        status = "EXACT_ID_IDENTITY_CONFLICT"
    elif exact:
        status = "EXACT_ID_TITLE_ARTIST"
    elif alternatives:
        status = "MULTIPLE_RECORDING_CANDIDATES" if len(alternatives) > 1 else "ONE_RECORDING_CANDIDATE"
    elif records:
        status = "PRIOR_POINTER_UNCONFIRMED"
    else:
        status = "NO_SOURCE_RECORDING_CANDIDATE"

    source_rows = []
    for record, basis in bases:
        marker = hs, record.source.key, record.number
        grouped = {state: join(field for field, (actual, _) in record.fields.items() if state == actual)
                   for state in ("VALID", "UNKNOWN", "INVALID")}
        source_rows.append({
            "HS_ID": hs, "source": record.source.key, "revision": record.source.rev, "blob": record.source.blob,
            "logical_record": record.number, "recording_id": record.recording_id,
            "match_basis": basis,
            "confidence": "HISTORICAL_EXACT_METADATA_ONLY" if basis == "EXACT_ID_TITLE_ARTIST" else "REVIEW_REQUIRED",
            "historical_schema_valid_fields": grouped["VALID"],
            "historical_unknown_fields": grouped["UNKNOWN"], "historical_invalid_fields": grouped["INVALID"],
            "source_genre_label_available": "YES" if record.genre_present else "NO",
            "prior_locator_comparison": previous.get(marker, ""),
            "rights_status": HELD_RIGHTS,
        })

    fields = []
    exact_fields = {
        field: [(record, record.fields[field][1]) for record in exact
                if field in record.fields and record.fields[field][0] == "VALID"]
        for field in PROVIDER_FIELDS
    }
    for field, (unit, before, _) in PROVIDER_FIELDS.items():
        exact_evidence = exact_fields[field]
        other_pointers = [record.pointer for record, basis in bases if basis != "EXACT_ID_TITLE_ARTIST"
                          and field in record.fields and record.fields[field][0] == "VALID"]
        agreement = field_agreement(field, [(record.source.key, value) for record, value in exact_evidence])
        if exact_evidence:
            availability = "EXACT_VALUE_HELD"
        elif other_pointers:
            availability = "CANDIDATE_VALUE_HELD"
        else:
            availability = "MISSING_OR_INVALID"
        fields.append({
            "HS_ID": hs, "field": field, "unit": unit,
            "before_candidate": "YES" if known(track[before]) else "NO",
            "evidence_status": availability, "releasable_value": "",
            "method": "historical_provider_snapshot",
            "confidence": ("HISTORICAL_EXACT_METADATA_ONLY" if exact_evidence else
                           "REVIEW_REQUIRED" if other_pointers else "NONE"),
            "source_agreement": agreement, "staging_comparison": compare_staging(track, field, exact_fields),
            "exact_source_rows": join(record.pointer for record, _ in exact_evidence),
            "other_source_rows": join(other_pointers), "rights_status": HELD_RIGHTS,
        })

    for field, (unit, before, method) in LOCAL_FIELDS.items():
        volume = bool(before and known(track[before]))
        fields.append({
            "HS_ID": hs, "field": field, "unit": unit, "before_candidate": "YES" if volume else "NO",
            "evidence_status": "INHERITED_STAGING_ONLY" if volume else "NOT_ESTABLISHED",
            "releasable_value": "", "method": method,
            "confidence": "INHERITED_UNVERIFIED" if volume else "NONE", "source_agreement": "",
            "staging_comparison": compare_staging(track, field, exact_fields) if field == "legacy_energy_bin" else "",
            "exact_source_rows": "", "other_source_rows": "",
            "rights_status": DEAM_LICENSE if field in {"perceived_arousal", "perceived_valence"} else "SEPARATE_REVIEW",
        })
    return status, alternatives, source_rows, fields, exact


def track_output(track, status, alternatives, fields, technical):
    return {
        **{key: track[key] for key in TRACK_FIELDS},
        "catalog_country": track["Country"] if known(track["Country"]) else "",
        "catalog_genre_candidate": track["Genre_candidate"],
        "catalog_subgenre_candidate": track["Subgenre_candidate"],
        "stored_recording_id": track["Recording_ID_stored"],
        "other_recording_ids_for_review": join(alternatives),
        "historical_recording_match": status,
        "historical_fields_with_exact_evidence": join(
            row["field"] for row in fields if row["evidence_status"] == "EXACT_VALUE_HELD"),
        "historical_fields_with_disagreement": join(
            row["field"] for row in fields if row["source_agreement"] == "EXACT_VALUES_DISAGREE"),
        "open_recording_check": technical,
        **{row["field"]: row["releasable_value"] for row in fields
           if row["method"] in {"wikidata_structured_recording", "musicbrainz_core_recording", "acousticbrainz_essentia"}},
        "verified_deam_recording_and_segment": "",
        "perceived_arousal_verified": "", "perceived_valence_verified": "",
        "content_suitability": "NOT_REVIEWED",
        "preview_status": "LEGACY_RETAINED" if track["Catalog"] == "legacy" else "STAGED_RETAINED",
        "rights_and_content_review": "PENDING_TRACK_LEVEL_REVIEW",
        "v3_recommendation_eligible": "NO",
        "research_eligible": "NO",
    }


def coverage(tracks, fields):
    counts = defaultdict(Counter)
    group_sizes = Counter()
    for track in tracks.values():
        for group in (("ALL", "ALL"), (track["Catalog"], "ALL"),
                      ("ALL", track["Genre_candidate"]), (track["Catalog"], track["Genre_candidate"])):
            group_sizes[group] += 1
    for row in fields:
        track = tracks[row["HS_ID"]]
        for group in (("ALL", "ALL"), (track["Catalog"], "ALL"),
                      ("ALL", track["Genre_candidate"]), (track["Catalog"], track["Genre_candidate"])):
            count = counts[group + (row["field"], row["unit"])]
            count["before"] += row["before_candidate"] == "YES"
            count["exact"] += row["evidence_status"] == "EXACT_VALUE_HELD"
            count["candidate_only"] += row["evidence_status"] == "CANDIDATE_VALUE_HELD"
            count["disagree"] += row["source_agreement"] == "EXACT_VALUES_DISAGREE"
            count["staging_disagree"] += row["staging_comparison"] == "STAGING_DISAGREES_WITH_EXACT_OBSERVATION"
            count["public"] += row["releasable_value"] != ""
    return [{
        "catalog": catalog, "genre_candidate": genre, "field": field, "unit": unit,
        "tracks": group_sizes[catalog, genre], "before_existing_candidate": tally["before"],
        "after_exact_historical_value_held": tally["exact"], "after_candidate_only_value_held": tally["candidate_only"],
        "after_exact_conflict": tally["disagree"], "staging_disagreement": tally["staging_disagree"],
        "after_public_open_value": tally["public"],
        "still_no_public_value_in_this_export": group_sizes[catalog, genre] - tally["public"],
    } for (catalog, genre, field, unit), tally in sorted(counts.items())]


def run(directory, output, open_inputs=None):
    tracks, prior_ids = read_tracks()
    matched, references, stats = provider_rows(directory, index_tracks(tracks, prior_ids))
    prior, locator_stats = verify_old_locators(references, tracks)
    # Import lazily in both CLI and tests to keep the pure historical audit independent.
    from scripts.feature_open_evidence import inspect_open_archives, open_fields, snapshot_index
    open_inputs = snapshot_index(open_inputs)
    open_archive_stats = inspect_open_archives(directory, tracks)
    release_rows, source_rows, field_rows, open_rows = [], [], [], []
    for hs, track in tracks.items():
        status, alternatives, sources, fields, exact = inspect_track(track, matched[hs], prior)
        checks, licensed = open_fields(track, exact, open_inputs)
        open_rows.extend(checks)
        fields.extend(licensed)
        release_rows.append(track_output(track, status, alternatives, fields, join(r["open_status"] for r in checks)))
        source_rows.extend(sources)
        field_rows.extend(fields)

    output.mkdir(parents=True, exist_ok=True)
    write_csv(output / "feature_completion_1516.csv", release_rows)
    write_csv(output / "feature_source_evidence.csv", source_rows)
    write_csv(output / "feature_field_evidence.csv", field_rows)
    write_csv(output / "feature_coverage_by_genre.csv", coverage(tracks, field_rows))
    write_csv(output / "feature_open_recording_checks.csv", open_rows)
    return {
        "source_stats": stats, "prior_locator_stats": dict(locator_stats), "track_count": len(tracks),
        "track_matches": dict(Counter(row["historical_recording_match"] for row in release_rows)),
        "open_track_values": len({r["HS_ID"] for r in field_rows if r["releasable_value"] != ""}),
        "open_observation_counts": dict(Counter(row["open_status"] for row in open_rows)),
        "open_archives": open_archive_stats,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-dir", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--open-inputs", type=Path)
    args = parser.parse_args()
    snapshot = json.loads(args.open_inputs.read_text()) if args.open_inputs else None
    print(json.dumps(run(args.source_dir, args.output, snapshot), sort_keys=True, indent=2))


if __name__ == "__main__":
    main()
