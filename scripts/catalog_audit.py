#!/usr/bin/env python3
"""Build offline review manifests without updating the app or its catalog."""

import argparse
import csv
import hashlib
import json
import re
import unicodedata
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from pathlib import Path
from urllib.parse import parse_qs, quote, urlencode, urlsplit

ROOT = Path(__file__).resolve().parents[1]
V3 = Path("data/v3")
ADDITIONS = Path("research/HILL_AND_STILL_genre_balance_additions.csv")
SNAPSHOT = "spotify-youtube-kaggle-v2"
SOURCE_SHA256 = "a08bda951ec1c62a2fbaeb5547141ba23dd7b16347f0e83bd043b1ba9cf168cd"
SPOTIFY_ID = re.compile(r"[A-Za-z0-9]{22}")
YOUTUBE_ID = re.compile(r"[A-Za-z0-9_-]{11}")
VERSION_RULES = {
    "live": r"\blive\b",
    "remix": r"\b(?:remix(?:ed)?|mashup|rework|flip|bootleg)\b",
    "cover": r"\b(?:cover(?:ed)?|tribute)\b",
    "acoustic": r"\b(?:acoustic|unplugged|stripped)\b",
    "instrumental": r"\binstrumental\b",
    "karaoke": r"\bkaraoke\b",
    "remaster": r"\bremaster(?:ed)?\b",
    "edit": r"\b(?:radio edit|single edit|clean edit|edit)\b",
    "extended": r"\b(?:extended|club mix)\b",
    "alternate": r"\b(?:alternate|alternative|mono|stereo|alternate take)\b",
    "demo": r"\b(?:demo|outtake)\b",
    "rerecorded": r"\b(?:re[ -]?record(?:ed|ing)?|taylor['’]?s version)\b",
    "sped_up": r"\b(?:sped[ -]?up|speed[ -]?up|nightcore)\b",
    "slowed": r"\b(?:slowed|slow[ -]?down)\b",
}
BRACKET = re.compile(r"\s*[\[(]([^\[\]()]+)[\])]\s*$")
DASH = re.compile(r"\s+[-–—]\s+")
TRAILING_VERSION = re.compile(
    r"\s+(?:live (?:at|from|in|on) .+|(?:\d{4} )?remaster(?:ed)?(?: \d{4})?|"
    r"acoustic version|radio edit|sped[ -]?up|slowed(?: and reverb)?)$", re.I
)
VIDEO_LABEL = re.compile(
    r"(?:(?:official|original|full|hd|hq|4k|animated|remastered)\s+)*"
    r"(?:music video|video clip|video|audio|lyric video|lyrics video|lyrics|visualizer|"
    r"official|hd|hq|4k)(?:\s+(?:hd|hq|4k))?$"
)
# Inherited genre flags named in POPULAR_REPLACEMENT_NOTES.md.
PRIOR_GENRE_REVIEW = {("dark necessities", "red hot chili peppers"), ("how to save a life", "the fray")}
GENRE_TERMS = {
    "Pop": r"\bpop\b",
    "Hip-Hop": r"\b(?:hip hop|rap|trap)\b",
    "Rock": r"\b(?:rock|punk|metal|grunge)\b",
    "Electronic": r"\b(?:electronic|edm|house|techno|trance|dubstep)\b",
    "Ambient": r"\b(?:ambient|nature|soundscape)\b",
    "Indie": r"\bindie\b",
    "Classical": r"\b(?:classical|baroque|romantic era)\b",
    "R&B/Soul": r"(?<!\w)(?:r b|rnb|soul)(?!\w)",
    "Country": r"\b(?:country|bluegrass)\b",
    "Jazz": r"\b(?:jazz|bebop)\b",
}
CANDIDATE_FIELDS = (
    "HS_ID", "catalog", "title", "artist", "stored_spotify_id", "spotify_id", "youtube_id",
    "source", "source_records", "match_basis", "track_status", "version_conflict", "review_flags",
    "historical_video_title", "historical_channel", "source_official_video", "source_licensed_flag",
    "historical_views", "historical_view_values_if_disagree", "confidence", "independent_identity",
    "live_embeddability", "youtube_search", "spotify_search",
)
SELECTION_FIELDS = (
    "HS_ID", "catalog", "title", "artist", "genre", "subgenre", "audit_flags",
    "duplicate_with", "prior_spotify_match", "expanded_spotify_review", "prior_popularity_match",
    "prior_replacement_shortlist", "playback_status", "rights_status", "content_suitability", "proposal",
)


def normalize(value):
    value = unicodedata.normalize("NFKC", value).casefold()
    return " ".join("".join(
        ch if unicodedata.category(ch)[0] in "LNM" else " " for ch in value
    ).split())


@dataclass(frozen=True)
class Title:
    name: str
    versions: frozenset[str]
    qualifiers: tuple[str, ...]


def title_parts(value, *, video=False):
    core = unicodedata.normalize("NFKC", value).strip()
    versions = set()
    qualifiers = []
    while core:
        suffix = BRACKET.search(core)
        pieces = DASH.split(core)
        if suffix and suffix.start():
            prefix, label = core[:suffix.start()], suffix[1]
        elif len(pieces) > 1:
            prefix, label = " - ".join(pieces[:-1]), pieces[-1]
        else:
            tail = TRAILING_VERSION.search(core)
            if not tail:
                break
            prefix, label = core[:tail.start()], tail[0]
        label = label.casefold().strip()
        found = {kind for kind, pattern in VERSION_RULES.items() if re.search(pattern, label)}
        if not found and not (video and VIDEO_LABEL.fullmatch(normalize(label))):
            break
        versions.update(found)
        if found:
            qualifiers.append(normalize(label))
        core = prefix.strip()
    return Title(normalize(core), frozenset(versions), tuple(sorted(qualifiers)))


def video_id(url):
    try:
        parsed = urlsplit(url)
    except ValueError:
        return ""
    if parsed.scheme != "https":
        return ""
    if parsed.netloc in {"youtube.com", "www.youtube.com", "m.youtube.com"}:
        if parsed.path == "/watch":
            values = parse_qs(parsed.query).get("v", [])
            value = values[0] if len(values) == 1 else ""
        else:
            value = parsed.path.removeprefix("/embed/") if parsed.path.startswith("/embed/") else ""
    elif parsed.netloc == "youtu.be":
        value = parsed.path.removeprefix("/")
    else:
        return ""
    return value if YOUTUBE_ID.fullmatch(value) else ""


def view_count(value):
    if not re.fullmatch(r"[0-9]+(?:\.0+)?", value):
        return None
    return int(value.partition(".")[0])


@dataclass(frozen=True)
class Evidence:
    title: str = ""
    channel: str = ""
    official: str = ""
    licensed: str = ""
    views: int | None = None


@dataclass(frozen=True)
class Record:
    number: int
    spotify: str
    youtube: str
    track: str
    artist: str
    video: Evidence


@dataclass
class SourceTable:
    by_id: dict = field(default_factory=lambda: defaultdict(list))
    by_title: dict = field(default_factory=lambda: defaultdict(list))
    by_base: dict = field(default_factory=lambda: defaultdict(list))
    counts: Counter = field(default_factory=Counter)
    physical_lines: int = 0
    pairs: set[tuple[str, str]] = field(default_factory=set)
    by_export_index: dict[str, tuple[str, str]] = field(default_factory=dict)


def csv_rows(path, required):
    with path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file, strict=True)
        header = reader.fieldnames or []
        if len(header) != len(set(header)) or not set(required).issubset(header):
            raise ValueError(f"{path.name}: unexpected or duplicate headers")
        try:
            for number, row in enumerate(reader, 1):
                if None in row or None in row.values():
                    raise ValueError(f"{path.name}: wrong column count in logical record {number}")
                yield number, reader.line_num, row
        except csv.Error as exc:
            raise ValueError(f"{path.name}: CSV error at physical line {reader.line_num}: {exc}") from exc


def read_snapshot(path):
    required = ("Uri", "Url_youtube", "Artist", "Track", "Title", "Channel",
                "Views", "Licensed", "official_video")
    source = SourceTable()
    for number, line, row in csv_rows(path, required):
        source.counts["records"] += 1
        source.physical_lines = line
        spotify = row["Uri"].removeprefix("spotify:track:") if row["Uri"].startswith("spotify:track:") else ""
        if not SPOTIFY_ID.fullmatch(spotify):
            source.counts["invalid_spotify_uri" if row["Uri"] else "missing_spotify_uri"] += 1
            spotify = ""
        youtube = video_id(row["Url_youtube"])
        if not youtube:
            source.counts["invalid_youtube_url" if row["Url_youtube"] else "missing_youtube_url"] += 1
        views = view_count(row["Views"])
        if views is None:
            source.counts["invalid_views" if row["Views"] else "missing_views"] += 1
        track, artist = row["Track"].strip(), row["Artist"].strip()
        if not (normalize(track) and normalize(artist)):
            source.counts["missing_track_or_artist"] += 1
        record = Record(number, spotify, youtube, track, artist,
                        Evidence(row["Title"], row["Channel"], row["official_video"],
                                 row["Licensed"], views))
        if spotify:
            source.by_id[spotify].append(record)
            if youtube:
                source.pairs.add((spotify, youtube))
        export_index = row.get("", "")
        if export_index:
            if export_index in source.by_export_index:
                raise ValueError(f"Duplicate snapshot export index {export_index}")
            source.by_export_index[export_index] = spotify, youtube
        if normalize(track) and normalize(artist):
            source.by_title[normalize(track), normalize(artist)].append(record)
            source.by_base[title_parts(track).name, normalize(artist)].append(record)
    return source


def keyed_csv(path, key, required=()):
    data = {}
    for _, _, row in csv_rows(path, (key, *required)):
        identity = row[key]
        if not re.fullmatch(r"S[0-9]{3,4}", identity) or identity in data:
            raise ValueError(f"{path.name}: invalid or duplicated catalog ID {identity!r}")
        data[identity] = row
    return data


@dataclass
class Track:
    id: str
    group: str
    title: str
    artist: str
    spotify: str
    genre: str
    subgenre: str
    flags: set[str] = field(default_factory=set)
    duplicates: set[str] = field(default_factory=set)

    @property
    def key(self):
        return normalize(self.title), normalize(self.artist)


def catalog(root):
    tracks = {}
    for group, path, spotify_field, suffix in (
        ("legacy", root / V3 / "library_clean_audit.csv", "Source_track_id", "_legacy"),
        ("staged", root / ADDITIONS, "Spotify_Track_ID", ""),
    ):
        metadata = ["Title", "Artist", "Country", "Genre", "Subgenre",
                    *[name + suffix for name in ("BPM", "Energy_1_5", "Valence_0_1", "Mood", "Goal")]]
        for identity, row in keyed_csv(path, "ID", (spotify_field, *metadata)).items():
            if identity in tracks:
                raise ValueError(f"Catalog IDs overlap: {identity}")
            provider_id = row[spotify_field]
            track = Track(identity, group, row["Title"], row["Artist"],
                          provider_id if SPOTIFY_ID.fullmatch(provider_id) else "",
                          row["Genre"], row["Subgenre"])
            if not track.spotify:
                track.flags.add("INVALID_STORED_SPOTIFY_ID" if provider_id else "MISSING_STORED_SPOTIFY_ID")
            for name in metadata:
                value = row[name].strip()
                if not value or value.casefold() in {"unknown", "na", "n/a", "null"}:
                    track.flags.add("MISSING_" + name.removesuffix("_legacy").upper())
            genre_evidence = {genre for genre, pattern in GENRE_TERMS.items()
                              if re.search(pattern, normalize(track.subgenre))}
            if (not track.genre or track.genre == "Other" or track.key in PRIOR_GENRE_REVIEW or
                    (genre_evidence and track.genre not in genre_evidence
                     and not (track.genre == "Indie" and genre_evidence <= {"Pop", "Rock"}))):
                track.flags.add("GENRE_REVIEW")
            tracks[identity] = track
    return tracks


@dataclass
class Candidate:
    spotify: str
    youtube: str
    records: list[tuple[Record, str]] = field(default_factory=list)
    prior: dict[str, Evidence] = field(default_factory=dict)


def prior_candidates(root, tracks, counts):
    raw = (root / "data/playback-links.js").read_text(encoding="utf-8")
    assignment = re.fullmatch(r"\s*(?://[^\n]*\n\s*)*window\.HS_PLAYBACK_LINKS\s*=\s*"
                              r"(\{.*\})\s*;\s*", raw, re.S)
    if not assignment:
        raise ValueError("Unexpected playback-links.js format")
    playback = json.loads(assignment[1])
    counts["playback_by_provider"] = dict(Counter(provider for row in playback.values() for provider in row))
    prior = defaultdict(dict)
    for identity, row in playback.items():
        spotify, youtube = row.get("spotify", ""), row.get("youtube", "")
        if spotify != tracks[identity].spotify:
            tracks[identity].flags.add("PLAYBACK_SPOTIFY_ID_DISAGREES")
        if youtube and YOUTUBE_ID.fullmatch(youtube):
            prior[identity][spotify, youtube] = {"data/playback-links.js": Evidence()}
        elif youtube:
            tracks[identity].flags.add("INVALID_PRIOR_YOUTUBE_ID")

    for batch in ("02", "03", "04"):
        path = root / V3 / f"youtube_candidate_batch_{batch}.csv"
        required = ("HS_ID", "Catalog", "Title", "Artist", "Spotify_ID", "YouTube_ID",
                    "Video_title", "Channel", "Source_row")
        for number, _, row in csv_rows(path, required):
            counts["prior_batch_rows"] += 1
            track = tracks[row["HS_ID"]]
            spotify, youtube = row["Spotify_ID"], row["YouTube_ID"]
            if not SPOTIFY_ID.fullmatch(spotify) or not YOUTUBE_ID.fullmatch(youtube):
                track.flags.add("INVALID_PRIOR_BATCH_ID")
                counts["invalid_prior_batch_ids"] += 1
                continue
            if (normalize(row["Title"]), normalize(row["Artist"])) != track.key or (
                    row["Catalog"] != {"legacy": "original", "staged": "addition"}[track.group]):
                track.flags.add("PRIOR_BATCH_CATALOG_DISAGREES")
            if track.spotify and spotify != track.spotify:
                track.flags.add("PRIOR_BATCH_SPOTIFY_ID_DISAGREES")
            candidate = prior[track.id].setdefault((spotify, youtube), {})
            label = f"{path.name}#{number}:reported_row={row['Source_row']}"
            candidate[label] = Evidence(row["Video_title"], row["Channel"])
    return prior


def review_metadata(root, tracks):
    matches = keyed_csv(root / V3 / "source_match_manifest.csv", "HS_ID",
                        ("Stored_source_id", "Match_status", "Same_ID_feature_conflict"))
    expanded = keyed_csv(root / V3 / "expanded_153_review.csv", "HS_ID", ("Expanded_status",))
    popularity = keyed_csv(root / V3 / "full_catalog_popularity_audit.csv", "HS_ID",
                           ("Spotify_ID", "Genre", "Match_status", "Official_video_title", "Channel"))
    shortlist = keyed_csv(root / V3 / "popular_replacement_shortlist.csv", "HS_candidate_ID", ("Spotify_ID",))
    legacy = {key for key, track in tracks.items() if track.group == "legacy"}
    staged = set(tracks) - legacy
    if set(matches) != legacy or not set(expanded) <= legacy or set(popularity) != set(tracks) or not set(shortlist) <= staged:
        raise ValueError("Existing review manifests do not cover the expected catalog groups")
    for identity, track in tracks.items():
        match, pop = matches.get(identity, {}), popularity[identity]
        if match and match["Stored_source_id"] != track.spotify:
            track.flags.add("SOURCE_MANIFEST_SPOTIFY_ID_DISAGREES")
        if match.get("Same_ID_feature_conflict") == "YES":
            track.flags.add("PRIOR_SAME_ID_FEATURE_CONFLICT")
        if track.spotify and pop["Spotify_ID"] and pop["Spotify_ID"] != track.spotify:
            track.flags.add("PRIOR_POPULARITY_SPOTIFY_ID_DISAGREES")
        if pop["Genre"] and normalize(pop["Genre"]) != normalize(track.genre):
            track.flags.add("PRIOR_GENRE_LABEL_DISAGREES")
        if identity in shortlist and shortlist[identity]["Spotify_ID"] != track.spotify:
            track.flags.add("PRIOR_SHORTLIST_SPOTIFY_ID_DISAGREES")
    return matches, expanded, popularity, shortlist


def track_candidates(track, source, prior):
    matches = {}
    if track.spotify:
        exact = source.by_id.get(track.spotify, ())
        for record in exact:
            candidate = matches.setdefault((record.spotify, record.youtube), Candidate(record.spotify, record.youtube))
            candidate.records.append((record, "STORED_SPOTIFY_ID"))
    else:
        exact = ()
    if not exact:
        title_records = source.by_title.get(track.key, ())
        available = source.by_base.get((title_parts(track.title).name, track.key[1]), ())
        exact_rows = {record.number for record in title_records}
        for record in available:
            candidate = matches.setdefault((record.spotify, record.youtube), Candidate(record.spotify, record.youtube))
            basis = "NORMALIZED_TITLE_ARTIST" if record.number in exact_rows else "VERSION_ALTERNATIVE"
            candidate.records.append((record, basis))
            if track.spotify and record.spotify != track.spotify:
                track.flags.add("NAME_MATCH_WITH_DIFFERENT_SPOTIFY_ID")
    for (spotify, youtube), refs in prior.items():
        candidate = matches.setdefault((spotify, youtube), Candidate(spotify, youtube))
        candidate.prior.update(refs)
        if not candidate.records:
            candidate.records.extend(
                (record, "PRIOR_PAIR_SNAPSHOT_LOOKUP") for record in source.by_id.get(spotify, ())
                if record.youtube == youtube
            )
    if not matches:
        matches[track.spotify, ""] = Candidate(track.spotify, "")
    return [matches[key] for key in sorted(matches)]


def video_evidence(track, evidence):
    song = title_parts(track.title)
    artist = track.key[1]
    parts = re.split(r"\s+[-–—]\s+|\s*[|•:]\s*", evidence.title)
    credited = False
    if artist and len(parts) > 1 and normalize(parts[0]) == artist:
        credited = True
        parts.pop(0)
    elif artist and len(parts) > 1 and normalize(parts[-1]) == artist:
        credited = True
        parts.pop()
    clip = title_parts(" - ".join(parts), video=True)
    title_with_artist = {f"{artist} {song.name}", f"{song.name} {artist}"}
    channel = re.sub(r"\s*(?:officialvevo|officialmusic|official|vevo|topic)$", "",
                     normalize(evidence.channel)).strip()
    title_matches = bool(song.name and (clip.name == song.name or clip.name in title_with_artist))
    artist_matches = bool(artist and (credited or clip.name in title_with_artist or channel == artist))
    return clip, title_matches, artist_matches


def grade(track, candidate):
    song = title_parts(track.title)
    flags = set()
    version_disagreement = set()
    bases = {basis for _, basis in candidate.records}
    plausible = False
    for record, basis in candidate.records:
        release = title_parts(record.track)
        recording_matches = (normalize(record.track), normalize(record.artist)) == track.key
        same_versions = (release.versions, release.qualifiers) == (song.versions, song.qualifiers)
        if not same_versions:
            version_disagreement.add("SOURCE_TRACK_VERSION_DIFFERS")
        if basis == "STORED_SPOTIFY_ID" and not recording_matches:
            flags.add("EXACT_ID_TITLE_OR_ARTIST_DIFFERS")
        if basis == "PRIOR_PAIR_SNAPSHOT_LOOKUP" and not recording_matches:
            flags.add("PRIOR_PAIR_CATALOG_TITLE_OR_ARTIST_UNCONFIRMED")
        if not record.youtube:
            continue
        clip, title_matches, artist_matches = video_evidence(track, record.video)
        if clip.versions != song.versions or (song.versions and clip.qualifiers != song.qualifiers):
            version_disagreement.add("VIDEO_VERSION_DIFFERS_OR_UNCONFIRMED")
        elif recording_matches and same_versions and title_matches and artist_matches:
            plausible = True
        if not title_matches:
            flags.add("VIDEO_TITLE_UNCONFIRMED")
        if not artist_matches:
            flags.add("VIDEO_ARTIST_OR_CHANNEL_UNCONFIRMED")
    for evidence in candidate.prior.values():
        if evidence.title:
            old, _, _ = video_evidence(track, evidence)
            if old.versions != song.versions or (song.versions and old.qualifiers != song.qualifiers):
                version_disagreement.add("PRIOR_VIDEO_VERSION_DIFFERS_OR_UNCONFIRMED")
    if "STORED_SPOTIFY_ID" in bases:
        basis = "STORED_SPOTIFY_ID"
    elif "NORMALIZED_TITLE_ARTIST" in bases:
        basis = ("TITLE_ARTIST_OTHER_SPOTIFY_ID" if track.spotify and candidate.spotify != track.spotify
                 else "NORMALIZED_TITLE_ARTIST")
    elif "VERSION_ALTERNATIVE" in bases:
        basis = "VERSION_ALTERNATIVE"
    elif bases:
        basis = "PRIOR_PAIR_SNAPSHOT_LOOKUP"
    elif candidate.prior:
        basis = "PRIOR_ONLY"
    else:
        basis = "NO_MATCH"
    if (basis in {"TITLE_ARTIST_OTHER_SPOTIFY_ID", "PRIOR_PAIR_SNAPSHOT_LOOKUP"}
            and track.spotify and track.spotify != candidate.spotify):
        flags.add("STORED_SPOTIFY_ID_DIFFERS")
    if candidate.prior and not candidate.records:
        flags.add("PRIOR_PAIR_ABSENT_FROM_FULL_SNAPSHOT")
    if not candidate.youtube and candidate.records:
        flags.add("SOURCE_VIDEO_ID_MISSING_OR_INVALID")
    if any(record.video.official == "False" for record, _ in candidate.records):
        flags.add("SOURCE_OFFICIAL_VIDEO_FLAG_FALSE")
    if any(record.video.licensed == "False" for record, _ in candidate.records):
        flags.add("SOURCE_LICENSED_FLAG_FALSE")
    eligible = (plausible and not version_disagreement and candidate.spotify and
                basis in {"STORED_SPOTIFY_ID", "NORMALIZED_TITLE_ARTIST"} and
                "EXACT_ID_TITLE_OR_ARTIST_DIFFERS" not in flags)
    return basis, flags, version_disagreement, bool(eligible)


def joined(values):
    return " | ".join(sorted({value for value in values if value}))


def evaluate(track, candidates, prior_popularity):
    rows = []
    for candidate in candidates:
        basis, flags, versions, eligible = grade(track, candidate)
        evidence = [record.video for record, _ in candidate.records]
        videos = [item for item in evidence if item.title]
        if not videos:
            videos = list(candidate.prior.values())
        views = sorted({item.views for item in evidence if candidate.youtube and item.views is not None})
        if len(views) > 1:
            flags.add("HISTORICAL_VIEW_VALUES_DIFFER")
        if candidate.youtube and prior_popularity["Official_video_title"] and videos:
            previous = normalize(prior_popularity["Official_video_title"])
            if not any(normalize(item.title) == previous for item in videos):
                flags.add("PRIOR_POPULARITY_VIDEO_TITLE_DIFFERS")
        if candidate.youtube and prior_popularity["Channel"] and videos:
            if not any(normalize(item.channel) == normalize(prior_popularity["Channel"]) for item in videos):
                flags.add("PRIOR_POPULARITY_CHANNEL_DIFFERS")
        if len({normalize(item.channel) for item in videos if item.channel}) > 1:
            flags.add("SOURCE_CHANNELS_DISAGREE")
            eligible = False
        confidence = "REVIEW" if candidate.youtube or candidate.records else "NONE"
        if eligible:
            strong = (basis == "STORED_SPOTIFY_ID" and {item.official for item in evidence} == {"True"})
            confidence = "EXACT_ID_HISTORICAL" if strong else "HISTORICAL_CANDIDATE"

        refs = [f"{SNAPSHOT}#{record.number}" for record, _ in candidate.records]
        refs.extend(candidate.prior)
        rows.append({
            "HS_ID": track.id, "catalog": track.group, "title": track.title, "artist": track.artist,
            "stored_spotify_id": track.spotify, "spotify_id": candidate.spotify, "youtube_id": candidate.youtube,
            "source": joined(([SNAPSHOT] if candidate.records else []) +
                             [reference.partition("#")[0] for reference in candidate.prior]),
            "source_records": joined(refs), "match_basis": basis, "version_conflict": joined(versions),
            "review_flags": joined(flags), "historical_video_title": joined(item.title for item in videos),
            "historical_channel": joined(item.channel for item in videos),
            "source_official_video": joined(item.official for item in evidence),
            "source_licensed_flag": joined(item.licensed for item in evidence),
            "historical_views": views[0] if len(views) == 1 else "",
            "historical_view_values_if_disagree": "|".join(map(str, views)) if len(views) > 1 else "",
            "confidence": confidence, "independent_identity": "NOT_VERIFIED" if candidate.youtube else "NO_VIDEO_ID",
            "live_embeddability": "NOT_VERIFIED" if candidate.youtube else "NO_VIDEO_ID",
        })

    supported = [row for row in rows if row["confidence"] in {"EXACT_ID_HISTORICAL", "HISTORICAL_CANDIDATE"}]
    known_pairs = {(row["spotify_id"], row["youtube_id"]) for row in rows if row["youtube_id"]}
    dispute = any(row["version_conflict"] or "EXACT_ID_TITLE_OR_ARTIST_DIFFERS" in row["review_flags"]
                  for row in rows)
    if len(known_pairs) > 1:
        track.flags.add("MULTIPLE_PLAYBACK_PAIRS")
    if dispute or len(known_pairs) > 1 or any("STORED_SPOTIFY_ID_DIFFERS" in row["review_flags"]
                                             for row in rows):
        status = "CONFLICT_REVIEW"
    elif len(supported) == 1:
        status = "HISTORICAL_MATCH"
    elif known_pairs and all(row["match_basis"] == "PRIOR_ONLY" for row in rows if row["youtube_id"]):
        status = "HISTORICAL_PRIOR_ONLY"
    elif known_pairs:
        status = "VIDEO_EVIDENCE_REVIEW"
    else:
        status = "UNKNOWN_VIDEO"
    query = " ".join([track.title, track.artist]).strip()
    for row in rows:
        row["track_status"] = status
        row["youtube_search"] = "https://www.youtube.com/results?" + urlencode({"search_query": query})
        row["spotify_search"] = "https://open.spotify.com/search/" + quote(query, safe="")
        if row["version_conflict"]:
            track.flags.add("RECORDING_VERSION_REVIEW")
        if any(flag in row["review_flags"] for flag in (
                "EXACT_ID_TITLE_OR_ARTIST_DIFFERS", "SOURCE_CHANNELS_DISAGREE",
                "PRIOR_PAIR_CATALOG_TITLE_OR_ARTIST_UNCONFIRMED",
                "PRIOR_POPULARITY_VIDEO_TITLE_DIFFERS", "PRIOR_POPULARITY_CHANNEL_DIFFERS")):
            track.flags.add("PLAYBACK_SOURCE_METADATA_REVIEW")
    return rows, status


def duplicate_groups(tracks, candidates):
    by_key, by_version, by_spotify = defaultdict(set), defaultdict(set), defaultdict(set)
    by_candidate_spotify, by_youtube = defaultdict(set), defaultdict(set)
    for track in tracks.values():
        if all(track.key):
            by_key[track.key].add(track.id)
            by_version[title_parts(track.title).name, track.key[1]].add(track.id)
        if track.spotify:
            by_spotify[track.spotify].add(track.id)
    for row in candidates:
        if row["spotify_id"]:
            by_candidate_spotify[row["spotify_id"]].add(row["HS_ID"])
        if row["youtube_id"]:
            by_youtube[row["youtube_id"]].add(row["HS_ID"])
    for groups, flag in ((by_key, "POSSIBLE_TITLE_ARTIST_DUPLICATE"),
                         (by_version, "SAME_SONG_VERSION_REVIEW"),
                         (by_spotify, "SHARED_STORED_SPOTIFY_ID"),
                         (by_candidate_spotify, "SHARED_CANDIDATE_SPOTIFY_ID"),
                         (by_youtube, "SHARED_CANDIDATE_YOUTUBE_ID")):
        for ids in groups.values():
            if len(ids) < 2:
                continue
            genres = {tracks[identity].genre for identity in ids}
            for identity in ids:
                tracks[identity].flags.add(flag)
                tracks[identity].duplicates.update(ids - {identity})
                if len(genres) > 1:
                    tracks[identity].flags.add("DUPLICATE_GENRE_DISAGREES")


def propose(track, status, old_reviews, has_official_id):
    matches, expanded, popularity, shortlist = old_reviews
    identity = track.id
    significant = track.flags - {"MISSING_COUNTRY"}
    if track.group == "legacy":
        proposal = ("RETAIN_AND_REVIEW" if significant or status != "HISTORICAL_MATCH"
                    else "RETAIN_EXISTING_PREVIEW")
    elif (identity in shortlist and status == "HISTORICAL_MATCH" and has_official_id and not significant):
        proposal = "PRIORITIZE_STAGED_REPLACEMENT_REVIEW"
    else:
        proposal = "KEEP_STAGED_FOR_REVIEW"
    return {
        "HS_ID": identity, "catalog": track.group, "title": track.title, "artist": track.artist,
        "genre": track.genre, "subgenre": track.subgenre, "audit_flags": joined(track.flags),
        "duplicate_with": joined(track.duplicates),
        "prior_spotify_match": matches.get(identity, {}).get("Match_status", ""),
        "expanded_spotify_review": expanded.get(identity, {}).get("Expanded_status", ""),
        "prior_popularity_match": popularity[identity]["Match_status"],
        "prior_replacement_shortlist": "YES" if identity in shortlist else "NO",
        "playback_status": status,
        "rights_status": "PENDING_RIGHTS_REVIEW", "content_suitability": "NOT_VERIFIED", "proposal": proposal,
    }


def write_csv(path, fields, rows):
    with path.open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=fields, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def audit(root, source_path, output):
    tracks = catalog(root)
    counts = Counter()
    prior = prior_candidates(root, tracks, counts)
    reviews = review_metadata(root, tracks)
    source = read_snapshot(source_path)
    candidates, states = [], {}
    for identity, track in tracks.items():
        proposals = track_candidates(track, source, prior.get(identity, {}))
        rows, states[identity] = evaluate(track, proposals, reviews[2][identity])
        candidates.extend(rows)
    duplicate_groups(tracks, candidates)
    exact_official = {row["HS_ID"] for row in candidates if row["confidence"] == "EXACT_ID_HISTORICAL"
                      and row["source_licensed_flag"] == "True"}
    selection = [propose(track, states[identity], reviews, identity in exact_official)
                 for identity, track in tracks.items()]

    output.mkdir(parents=True, exist_ok=True)
    write_csv(output / "catalog_playback_candidates.csv", CANDIDATE_FIELDS, candidates)
    write_csv(output / "catalog_selection_proposal.csv", SELECTION_FIELDS, selection)
    counts["prior_pair_count"] = sum(map(len, prior.values()))
    counts["prior_track_count"] = len(prior)
    counts["prior_pairs_reproduced_in_snapshot"] = sum(
        pair in source.pairs for pairs in prior.values() for pair in pairs
    )
    counts["prior_batch_export_indices_confirmed"] = sum(
        source.by_export_index.get(reference.split("reported_row=", 1)[1]) == pair
        for pairs in prior.values() for pair, refs in pairs.items()
        for reference in refs if "reported_row=" in reference
    )
    counts["manifest_rows"] = len(candidates)
    counts["manifest_unique_youtube_ids"] = len({row["youtube_id"] for row in candidates if row["youtube_id"]})
    counts["source_csv"] = dict(source.counts)
    counts["source_physical_lines"] = source.physical_lines
    counts["source_unique_spotify_ids"] = len(source.by_id)
    counts["source_unique_spotify_youtube_pairs"] = len(source.pairs)
    counts["source_unique_youtube_ids"] = len({youtube for _, youtube in source.pairs})
    counts["independently_verified_tracks"] = 0
    counts["live_embeddability_verified_tracks"] = 0
    for group in ("legacy", "staged"):
        relevant = [track for track in tracks.values() if track.group == group]
        rows = [row for row in candidates if row["catalog"] == group]
        counts[group] = {
            "tracks": len(relevant),
            "with_stored_spotify_id": sum(bool(track.spotify) for track in relevant),
            "with_any_youtube_candidate": len({row["HS_ID"] for row in rows if row["youtube_id"]}),
            "with_any_snapshot_pair": len({row["HS_ID"] for row in rows if row["youtube_id"] and SNAPSHOT in row["source"]}),
            "status": dict(Counter(states[track.id] for track in relevant)),
            "flags": dict(Counter(flag for track in relevant for flag in track.flags)),
            "proposals": dict(Counter(row["proposal"] for row in selection if row["catalog"] == group)),
        }
    return dict(counts)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True, help="Extracted, pinned Spotify_Youtube.csv")
    parser.add_argument("--output", type=Path, required=True, help="Directory for the two CSV manifests")
    args = parser.parse_args()
    with args.source.open("rb") as file:
        digest = hashlib.file_digest(file, "sha256").hexdigest()
    if digest != SOURCE_SHA256:
        parser.error(f"source SHA-256 mismatch: {digest}")
    print(json.dumps(audit(ROOT, args.source, args.output), indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
