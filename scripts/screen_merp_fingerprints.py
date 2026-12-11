"""Compare three licensed reference WAVs with DEAM and PMEmo research ZIPs."""
import argparse
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zipfile import BadZipFile, ZipFile

import numpy as np
from scipy.fft import irfft, next_fast_len, rfft

MIN_FRAMES = 120
REVIEW = 0.78


def fingerprint(audio):
    source = "pipe:0" if isinstance(audio, bytes) else str(audio)
    command = ["ffmpeg", "-v", "error", "-xerror", "-cpucount", "1", "-threads", "1",
               "-filter_threads", "1", "-i", source, "-map", "0:a:0", "-f", "chromaprint",
               "-algorithm", "1", "-fp_format", "raw", "pipe:1"]
    raw = subprocess.check_output(command, input=audio if isinstance(audio, bytes) else None)
    words = np.frombuffer(raw, dtype="<u4")
    masks = np.arange(32, dtype=np.uint32)[:, None]
    return ((words[None, :] >> masks) & 1).astype(np.float32) * 2 - 1


def score(query, reference):
    n, m = query.shape[1], reference.shape[1]
    if min(n, m) < MIN_FRAMES:
        return None
    width = next_fast_len(n + m - 1, real=True)
    corr = rfft(query, width, axis=1) * rfft(reference[:, ::-1], width, axis=1)
    products = irfft(corr.sum(axis=0), width)[:n + m - 1]
    offset = np.arange(1 - m, n)
    overlap = np.minimum(n, offset + m) - np.maximum(0, offset)
    keep = overlap >= MIN_FRAMES
    return float(np.clip((.5 + products[keep] / (64 * overlap[keep])).max(), 0, 1))


def scan(path, queries):
    with ZipFile(path) as archive:
        names = [n for n in archive.namelist() if Path(n).suffix.lower() in {".mp3", ".wav", ".flac"}
                 and not n.startswith("__MACOSX/") and not Path(n).name.startswith(".")]
        if not names:
            raise ValueError("Audio archive is empty")
        def worker(name):
            try:
                audio = fingerprint(archive.read(name))
                return name, {song: score(query, audio) for song, query in queries.items()}, None
            except (OSError, ValueError, BadZipFile, subprocess.CalledProcessError) as error:
                return name, None, type(error).__name__

        scores = {song: [] for song in queries}
        errors, short = [], 0
        with ThreadPoolExecutor(max_workers=3) as pool:
            for index, (name, result, error) in enumerate(pool.map(worker, names), 1):
                if error:
                    errors.append({"entry": name, "reason": error})
                elif any(value is None for value in result.values()):
                    short += 1
                else:
                    for song, similarity in result.items():
                        scores[song].append({"entry": name, "score": similarity})
                if index % 300 == 0:
                    print(f"{path.name}: {index}/{len(names)}", flush=True, file=sys.stderr)
    return {
        "entries": len(names), "compared": len(names) - len(errors) - short,
        "errors": errors, "short": short,
        "top_matches": {song: sorted(rows, key=lambda row: row["score"], reverse=True)[:3]
                        for song, rows in scores.items()},
        "flagged": {song: [row for row in rows if row["score"] >= REVIEW] for song, rows in scores.items()},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("wavs", nargs=3, type=Path)
    parser.add_argument("--archive", type=Path, required=True)
    parser.add_argument("--deam-control", type=Path)
    args = parser.parse_args()
    queries = {path.stem: fingerprint(path) for path in args.wavs}
    controls = {}
    for path in args.wavs:
        snippet = subprocess.check_output(["ffmpeg", "-v", "error", "-ss", "8", "-i", str(path),
                                          "-t", "22", "-ac", "1", "-ar", "22050", "-b:a", "64k",
                                          "-f", "mp3", "pipe:1"])
        controls[path.stem] = score(queries[path.stem], fingerprint(snippet))
    if args.deam_control:
        with ZipFile(args.archive) as archive:
            controls["merp_0505_58_vs_deam_266"] = score(
                fingerprint(args.deam_control), fingerprint(archive.read("MEMD_audio/266.mp3")))
    if any(value is None or value < REVIEW for value in controls.values()):
        raise ValueError("A positive control failed")
    result = {"minimum_overlap_frames": MIN_FRAMES, "review_threshold": REVIEW,
              "controls": controls, "corpus": scan(args.archive, queries)}
    print(json.dumps(result, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
