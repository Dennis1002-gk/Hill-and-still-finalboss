#!/usr/bin/env python3
"""Check pinned, licensed MERP input files without model inference or timestamp assumptions."""

import argparse
import hashlib
import json
import wave
from pathlib import Path

import duckdb
import numpy as np
from scipy import fft


MERP_REVISION = "04d90b60d92f079f2e25759e48f233094f7af84a"
ANNOTATION_HASH = "0469927620c4d9fb8a20cdcef7badd1eff15860f5af563d5c2101d654f73a13f"
WAV_HASHES = {
    "00_883": "5b7d4239c8d25e43e37d2c4f5baed849f52aa9eae2816b2966cdb9aebaa33600",
    "10_130": "0a9463c21edd89c374eda4b2e81fd428904610eccaafc681ce89fd0c270c826d",
    "10_942": "547b5c927c653ff3fcad310a95a6ccf35bf943cef842db2e94967573ee085291",
}
UPSTREAM_METHOD = "58bd553938f76a1e9e94a1514152eebc6f26892c"


def check_hash(path, expected):
    with path.open("rb") as stream:
        actual = hashlib.file_digest(stream, "sha256").hexdigest()
    if actual != expected:
        raise ValueError(f"Unverified input {path.name}: SHA-256 mismatch")


def decode(path):
    with wave.open(str(path), "rb") as stream:
        rate = stream.getframerate()
        channels = stream.getnchannels()
        if stream.getsampwidth() != 2 or stream.getcomptype() != "NONE":
            raise ValueError(f"{path.name}: expected uncompressed 16-bit PCM WAV")
        expected_frames = stream.getnframes()
        samples = np.frombuffer(stream.readframes(expected_frames), dtype="<i2")
        if len(samples) != expected_frames * channels:
            raise ValueError(f"{path.name}: truncated PCM data")
    mono = samples.reshape(-1, channels).mean(axis=1, dtype=np.float32) / 32768
    return rate, channels, mono


def acoustic_summary(mono, rate):
    frame_size = round(rate * 0.025)
    hop = round(rate * 0.010)
    if len(mono) < frame_size:
        raise ValueError("Audio shorter than one frame")
    frames = np.lib.stride_tricks.sliding_window_view(mono, frame_size)[::hop]
    dbfs = []
    centroids = []
    frequencies = fft.rfftfreq(frame_size, 1 / rate)
    taper = np.hanning(frame_size).astype(np.float32)
    # Limit temporary FFT memory independently of the length of the recording.
    for start in range(0, len(frames), 256):
        chunk = frames[start:start + 256]
        rms = np.sqrt(np.square(chunk).mean(axis=1))
        dbfs.append(20 * np.log10(np.maximum(rms, 1e-6)))
        magnitude = np.abs(fft.rfft(chunk * taper, axis=1))
        total = magnitude.sum(axis=1)
        nonzero = total > 0
        centroids.append((magnitude[nonzero] @ frequencies) / total[nonzero])
    loudness = np.concatenate(dbfs)
    spectral_centroid = np.concatenate(centroids)
    low, high = np.percentile(loudness, [10, 90])
    return {
        "complete_frames": len(frames),
        "rms_dbfs": float(20 * np.log10(max(np.sqrt(np.square(mono).mean()), 1e-6))),
        "frame_rms_db_p90_minus_p10": float(high - low),
        "mean_magnitude_spectral_centroid_hz": float(spectral_centroid.mean()) if spectral_centroid.size else None,
    }


def measure_labels(db, parquet, song, duration):
    rows = db.execute(
        "SELECT rater_id, arousal, valence FROM read_parquet(?) WHERE song_id = ?",
        [str(parquet), song],
    ).fetchall()
    if not rows or len({rater for rater, _, _ in rows}) != len(rows):
        raise ValueError(f"{song}: missing labels or repeated per-song annotator")
    lengths = {(len(arousal), len(valence)) for _, arousal, valence in rows}
    if len(lengths) != 1:
        raise ValueError(f"{song}: inconsistent annotation shape")
    arousal_length, valence_length = next(iter(lengths))
    if arousal_length == 0 or arousal_length != valence_length:
        raise ValueError(f"{song}: labels do not have matching non-empty sequences")
    for _, arousal, valence in rows:
        values = np.array([arousal, valence], dtype=float)
        if not np.isfinite(values).all() or (np.abs(values) > 1.0 + 1e-6).any():
            raise ValueError(f"{song}: missing, non-finite or out-of-scale annotation")
    # This diagnostic compares durations. The parquet has no per-sample timestamps.
    return {
        "annotators": len(rows),
        "steps_per_annotator": arousal_length,
        "duration_if_10_hz_sec": arousal_length / 10,
        "duration_if_2_hz_sec": arousal_length / 2,
        "end_residual_if_2_hz_and_15_sec_prefix": round(duration - 15 - arousal_length / 2, 6),
    }


def run(wavs, parquet):
    check_hash(parquet, ANNOTATION_HASH)
    result = {
        "merp_revision": MERP_REVISION,
        "annotation_sha256": ANNOTATION_HASH,
        "upstream_method_revision": UPSTREAM_METHOD,
        "cadence_assessment": "The card states 10 Hz. The processed lengths and upstream group averaging by five support 0.5-second steps for these rows.",
        "alignment_status": "Timing preflight only. Upstream features trim 15 seconds, and labels keep a suffix of the feature length. A sample-level origin is unverified.",
        "extractor": {
            "numpy": np.__version__,
            "scipy": __import__("scipy").__version__,
            "duckdb": duckdb.__version__,
            "input": "Pinned native-rate PCM WAV with arithmetic channel averaging",
            "frame_sec": 0.025, "hop_sec": 0.010,
            "rms_floor": 1e-6,
            "centroid": "Hann-windowed RFFT magnitude, mean over nonzero frames",
        },
        "tracks": [],
    }
    with duckdb.connect() as db:
        for song, expected in WAV_HASHES.items():
            path = wavs / f"{song}.wav"
            check_hash(path, expected)
            rate, channels, mono = decode(path)
            duration = len(mono) / rate
            result["tracks"].append({
                "id": song,
                "wav_sha256": expected,
                "native_sample_rate_hz": rate,
                "channels": channels,
                "duration_sec": round(duration, 6),
                "acoustic": acoustic_summary(mono, rate),
                "annotations": measure_labels(db, parquet, song, duration),
            })
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("wavs", type=Path, help="Directory with the three previously licensed WAVs")
    parser.add_argument("parquet", type=Path, help="Pinned MERP annotations_filtered.parquet")
    args = parser.parse_args()
    print(json.dumps(run(args.wavs, args.parquet), ensure_ascii=False, indent=2, allow_nan=False))
