"""Audit the MERP WAV headers and public track-license metadata, without audio inference."""
import argparse
import ast
import csv
import hashlib
import io
import json
import re
import struct
import subprocess
import unicodedata
import urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit
from zipfile import ZipFile

HF_REVISION = "04d90b60d92f079f2e25759e48f233094f7af84a"
SELECTION_REVISION = "cdbc3d5f9fcf0d5d51896c468528866ed9878241"
HF = "https://huggingface.co"
DATASET = "amaai-lab/MERP"
SELECTION = (
    f"https://raw.githubusercontent.com/dorienh/MERP/{SELECTION_REVISION}/"
    "analysis/codes/song_selection.py"
)
GROUP_PREFIXES = {"group1": "0505", "group2": "11", "group3": "01", "group4": "10", "group5": "00"}
LICENSE_RE = re.compile(r"https?://(?:www\.)?creativecommons\.org/licenses/[a-z-]+/\d+\.\d+(?:/[a-z]{2}(?=/|\s|$))?", re.I)
CONTENTS = {"IART", "INAM", "ICOP", "ICMT", "IPRD", "IPRT"}


def fetch(url, limit, headers=None):
    request = urllib.request.Request(url, headers=headers or {})
    with urllib.request.urlopen(request, timeout=15) as response:
        return response.read(limit), response.geturl(), response.status, response.headers


def selected_ids():
    source, _, _, _ = fetch(SELECTION, 150000)
    groups = {}
    for node in ast.parse(source).body:
        if isinstance(node, ast.Assign) and len(node.targets) == 1 and isinstance(node.targets[0], ast.Name):
            name = node.targets[0].id
            if name in GROUP_PREFIXES:
                groups[name] = ast.literal_eval(node.value)
    if set(groups) != set(GROUP_PREFIXES) or any(len(group) != 10 for group in groups.values()):
        raise ValueError("Unexpected selection script groups")
    return {
        f"{GROUP_PREFIXES[group]}_{index.removeprefix('Chart_')}": index
        for group, indices in groups.items() for index in indices
    }


def riff_tags(data):
    if data[:4] != b"RIFF" or data[8:12] != b"WAVE":
        raise ValueError("Expected RIFF/WAVE header")
    tags = {}
    offset = 12
    while offset + 8 <= len(data):
        tag, size = struct.unpack_from("<4sI", data, offset)
        start = offset + 8
        end = start + size
        if tag == b"data":
            return tags
        if end > len(data):
            raise ValueError("Metadata exceeds sampled header range")
        if tag == b"LIST" and data[start:start + 4] == b"INFO":
            cursor = start + 4
            while cursor + 8 <= end:
                key, length = struct.unpack_from("<4sI", data, cursor)
                value_start = cursor + 8
                if value_start + length > end:
                    raise ValueError("Malformed INFO chunk")
                key = key.decode("ascii", errors="replace")
                if key in CONTENTS:
                    tags[key] = data[value_start:value_start + length].rstrip(b"\0").decode("utf-8", errors="replace")
                cursor = value_start + length + length % 2
        offset = end + size % 2
    raise ValueError("No audio chunk header in sampled range")


def normalize(text):
    return "".join(c for c in unicodedata.normalize("NFKD", text).casefold() if c.isalnum())


def licenses(text):
    return sorted({f"https://creativecommons.org{urlsplit(url).path.rstrip('/')}/" for url in LICENSE_RE.findall(text)})


def fma_url(url):
    parts = urlsplit(url)
    if parts.hostname != "freemusicarchive.org" or not parts.path.startswith("/music/"):
        return None
    return urlunsplit(("https", parts.hostname, parts.path.rstrip("/") + "/", "", ""))


def fma_archive(path):
    by_url = defaultdict(list)
    by_name = defaultdict(list)
    with path.open(encoding="utf-8-sig", newline="") as metadata:
        for row in csv.DictReader(metadata):
            entry = {k: row[k] for k in ("track_id", "track_title", "artist_name", "album_title",
                                         "track_url", "license_url", "track_duration")}
            if url := fma_url(row["track_url"]):
                by_url[url].append(entry)
            names = normalize(row["track_title"]), normalize(row["artist_name"])
            if all(names):
                by_name[names].append(entry)
    return by_url, by_name


def match_fma(tags, license_urls, track_url, archive):
    by_url, by_name = archive
    title, artist, album = (normalize(tags.get(key, "")) for key in ("INAM", "IART", "IPRD"))
    named = by_name.get((title, artist), ())
    matches = [entry for entry in by_url.get(track_url, ()) if entry in named]
    if len(matches) == 1:
        entry = matches[0]
        archive_licenses = licenses(entry["license_url"])
        status = (
            "header_and_fma_agree" if len(license_urls) == 1 and license_urls == archive_licenses else
            "license_conflict" if license_urls and archive_licenses else
            "exact_url_and_credit_archive_license_only" if len(archive_licenses) == 1 else
            "exact_recording_license_unconfirmed"
        )
        return status, matches
    matches = [entry for entry in named if album and normalize(entry["album_title"]) == album]
    if matches:
        return "title_artist_album_candidate", matches
    if named:
        return "title_artist_candidate", list(named)
    return ("header_license_only" if len(license_urls) == 1 else "license_missing"), []


def inspect(song, chart, entry, archive):
    probe_url = f"{HF}/datasets/{DATASET}/resolve/{HF_REVISION}/audio/{song}.wav"
    result = {
        "song_id": song, "selection_id": chart, "wav_sha256_published": entry["lfs"]["oid"],
        "wav_size_published": entry["size"],
    }
    try:
        contents, _, status, headers = fetch(probe_url, 8192, {"Range": "bytes=0-8191"})
        if status != 206 or not headers.get("Content-Range", "").startswith("bytes 0-"):
            raise ValueError("Server did not return the requested header range")
        tags = riff_tags(contents)
    except (OSError, ValueError) as error:
        return {**result, "status": "header_unavailable", "detail": str(error)}
    title, artist = tags.get("INAM"), tags.get("IART")
    license_urls = licenses(tags.get("ICOP", "") + "\n" + tags.get("ICMT", ""))
    url_match = re.search(r"^URL:\s*(https?://\S+)", tags.get("ICMT", ""), re.M)
    track_url = fma_url(url_match[1]) if url_match else None
    result.update(title=title, artist=artist, album=tags.get("IPRD"),
                  license_urls_in_header=license_urls, fma_track_url=track_url)
    result["status"], result["fma_matches"] = match_fma(tags, license_urls, track_url, archive)
    return result


def deam_metadata(path):
    names = set()
    with ZipFile(path) as archive:
        for year in (2013, 2014, 2015):
            with archive.open(f"metadata/metadata_{year}.csv") as source:
                for raw in csv.DictReader(io.TextIOWrapper(source, encoding="utf-8-sig")):
                    fields = {key.strip().lower(): value for key, value in raw.items() if key}
                    title = fields.get("song title") or fields.get("track") or fields.get("title")
                    artist = fields.get("artist")
                    if title and artist:
                        names.add((normalize(title), normalize(artist)))
    return names


def annotate_deam(results, deam_path):
    songs = deam_metadata(deam_path)
    artists = {artist for _, artist in songs}
    for row in results:
        title = normalize(row.get("title") or "")
        artist = normalize(row.get("artist") or "")
        row["deam_title_artist_overlap"] = (title, artist) in songs
        row["deam_artist_overlap"] = artist in artists
    corroborated = [row for row in results if row["status"] == "header_and_fma_agree"]
    priority = [
        row["song_id"] for row in corroborated
        if not row["deam_artist_overlap"]
        and urlsplit(row["license_urls_in_header"][0]).path.split("/")[2] in {"by", "by-sa"}
    ]
    return {
        "metadata_sha256": hashlib.sha256(deam_path.read_bytes()).hexdigest(),
        "candidate_exact_title_artist_overlaps": [row["song_id"] for row in results if row["deam_title_artist_overlap"]],
        "corroborated_exact_title_artist_overlaps": [row["song_id"] for row in corroborated if row["deam_title_artist_overlap"]],
        "corroborated_artist_overlaps": [row["song_id"] for row in corroborated if row["deam_artist_overlap"]],
        "priority_by_or_by_sa_without_exact_deam_artist_match": priority,
    }


def audit(annotations, fma_metadata, deam_path):
    import duckdb
    connection = duckdb.connect(":memory:")
    rows = connection.execute(
        "select song_id, count(*) from read_parquet(?) group by song_id", [str(annotations)]
    ).fetchall()
    annotation_ids = {row[0] for row in rows}
    from_archive, _, _, _ = fetch(f"{HF}/api/datasets/{DATASET}/tree/{HF_REVISION}/audio?limit=100", 100000)
    published = {Path(entry["path"]).stem: entry for entry in json.loads(from_archive)}
    songs = selected_ids()
    anchors = {"deam_115", "deam_1334", "deam_343", "deam_745"}
    if len(songs) != 50 or set(published) != annotation_ids or set(songs) | anchors != annotation_ids:
        raise ValueError("MERP archive, annotation and the authors' selection do not match")
    archive = fma_archive(fma_metadata)
    with ThreadPoolExecutor(max_workers=6) as pool:
        futures = [pool.submit(inspect, song, songs[song], published[song], archive) for song in sorted(songs)]
        results = [future.result() for future in futures]
    statuses = dict(sorted(Counter(row["status"] for row in results).items()))
    return {
        "hf_revision": HF_REVISION,
        "selection_revision": SELECTION_REVISION,
        "annotations_sha256": hashlib.sha256(annotations.read_bytes()).hexdigest(),
        "fma_raw_tracks_sha256": hashlib.sha256(fma_metadata.read_bytes()).hexdigest(),
        "annotation_rows": sum(row[1] for row in rows),
        "excluded_deam_anchors": sorted(anchors),
        "status_counts": statuses,
        "deam_metadata_overlap": annotate_deam(results, deam_path),
        "experiment_ready_tracks": 0,
        "limitations": [
            "The three priority WAV files can be verified separately. Other WAV checksums are published metadata.",
            "No audio fingerprints, emotion predictions or external benchmark metrics were computed.",
            "Cross-corpus recording overlap and license obligations still require review before evaluation."
        ],
        "tracks": results,
    }


def annotate_pmemo(results, path):
    """Compare public track credits; a match does not establish identical audio."""
    with path.open(encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source, strict=True)
        if not {"song_id", "artist", "song_title"}.issubset(reader.fieldnames or ()):
            raise ValueError("Unexpected PMEmo metadata schema")
        rows = list(reader)
    ids = {row["song_id"] for row in rows}
    if "" in ids or len(ids) != len(rows):
        raise ValueError("PMEmo contains empty or duplicate song IDs")

    def artist_keys(artist):
        return {key for part in re.split(r"\+|;|\s+(?:featuring|feat\.?|ft\.?)\s+", artist, flags=re.I)
                if (key := normalize(part))}

    entries = [(normalize(row["song_title"]), artist_keys(row["artist"])) for row in rows]
    named_artists = set().union(*(artists for _, artists in entries))
    title_artist = [row["song_id"] for row in results
                    if any(normalize(row.get("title") or "") == title
                           and artist_keys(row.get("artist") or "") & artists for title, artists in entries)]
    artist = [row["song_id"] for row in results if artist_keys(row.get("artist") or "") & named_artists]
    return {
        "metadata_sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
        "rows": len(rows), "distinct_song_ids": len(ids),
        "rows_without_title_or_artist": sum(not title or not artists for title, artists in entries),
        "title_artist_matches": title_artist, "artist_matches": artist,
        "limitation": "Exact normalized credit comparison with common collaborator separators only.",
    }


def verify_wavs(report, directory):
    priority = set(report["deam_metadata_overlap"]["priority_by_or_by_sa_without_exact_deam_artist_match"])
    results = []
    for row in report["tracks"]:
        song = row["song_id"]
        if song not in priority:
            continue
        path = directory / f"{song}.wav"
        with path.open("rb") as audio:
            checksum = hashlib.file_digest(audio, "sha256").hexdigest()
        size = path.stat().st_size
        if checksum != row["wav_sha256_published"] or size != row["wav_size_published"]:
            raise ValueError(f"WAV differs from published object: {song}")
        probe = subprocess.check_output(
            ["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries",
             "stream=codec_name,sample_rate,channels,duration", "-of", "json", str(path)], text=True
        )
        subprocess.run(
            ["ffmpeg", "-v", "error", "-xerror", "-i", str(path), "-map", "0:a:0", "-f", "null", "-"],
            check=True
        )
        results.append({"song_id": song, "sha256": checksum, "bytes": size,
                        "decode": "ok", "audio": json.loads(probe)["streams"][0]})
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("annotations", type=Path)
    parser.add_argument('fma_raw_tracks', type=Path)
    parser.add_argument('deam_metadata_zip', type=Path)
    parser.add_argument("--audio-dir", type=Path, help="Optional directory with the three already acquired priority WAVs")
    parser.add_argument("--pmemo-metadata", type=Path, help="Optional PMEmo 2018 metadata.csv")
    args = parser.parse_args()
    report = audit(args.annotations, args.fma_raw_tracks, args.deam_metadata_zip)
    if args.pmemo_metadata:
        report["pmemo_metadata_overlap"] = annotate_pmemo(report["tracks"], args.pmemo_metadata)
    if args.audio_dir:
        report["priority_wav_integrity"] = verify_wavs(report, args.audio_dir)
    print(json.dumps(report, indent=2, ensure_ascii=False))
