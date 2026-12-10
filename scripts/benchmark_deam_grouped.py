"""Offline DEAM research benchmark. Outputs aggregate metrics only."""
import argparse
import csv
import hashlib
import io
import json
import math
import re
import unicodedata
from pathlib import Path
from zipfile import ZipFile

import numpy as np
import pandas as pd
import sklearn
from sklearn.decomposition import PCA
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import ExtraTreesRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import GroupShuffleSplit
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from threadpoolctl import threadpool_limits

FEATURE_SHA = "f09044497e415fe22b999051cdee59d479db2486f73f896603ae4f7fe73c0ff6"
TARGETS = ("valence", "arousal")
SEED = 42


def checksum(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def artist_labels(metadata):
    artists = {}
    with ZipFile(metadata) as archive:
        for year in (2013, 2014, 2015):
            with archive.open(f"metadata/metadata_{year}.csv") as source:
                for row in csv.DictReader(io.TextIOWrapper(source, encoding="utf-8-sig", errors="strict")):
                    fields = {key.strip().lower(): value for key, value in row.items() if key}
                    song = (fields.get("song_id") or fields.get("id") or "").strip()
                    artist = (fields.get("artist") or "").strip()
                    if song.isdecimal() and artist:
                        artists.setdefault(int(song), set()).add(artist)
    return artists


def artist_keys(names):
    keys = set()
    for name in names:
        normalized = unicodedata.normalize("NFKD", name).casefold()
        parts = re.split(r"\s+(?:feat\.?|ft\.?|featuring|with)\s+", normalized)
        for part in parts:
            key = "".join(c for c in part if c.isalnum())
            if key and key not in {"unknown", "na", "variousartists", "notavailable"}:
                keys.add(key)
    return keys


def make_groups(features, credits):
    parents = list(range(len(credits)))
    owners = {}

    def root(index):
        while index != parents[index]:
            parents[index] = parents[parents[index]]
            index = parents[index]
        return index

    for index, (vector, artists) in enumerate(zip(features, credits, strict=True)):
        keys = [("feature", vector.tobytes())]
        keys.extend(("artist", artist) for artist in artists)
        for key in keys:
            other = owners.setdefault(key, index)
            parents[root(index)] = root(other)
    return np.array([root(index) for index in range(len(credits))])


def split(indices, groups, portion, seed):
    train, hold = next(GroupShuffleSplit(n_splits=1, test_size=portion, random_state=seed)
                       .split(indices, groups=groups[indices]))
    return indices[train], indices[hold]


def metrics(actual, predicted):
    results = {}
    for index, target in enumerate(TARGETS):
        y, p = actual[:, index], predicted[:, index]
        distance = y.var() + p.var() + (y.mean() - p.mean()) ** 2
        results[target] = {
            "mae": float(mean_absolute_error(y, p)),
            "rmse": float(np.sqrt(mean_squared_error(y, p))),
            "r2": float(r2_score(y, p)),
            "ccc": float(2 * np.mean((y - y.mean()) * (p - p.mean())) / distance) if distance else None,
        }
    return results


def predict(model, features):
    return np.clip(model.predict(features), 1, 9)


def coverage(actual, predicted, radius, groups):
    covered = np.max(np.abs(actual - predicted), axis=1) <= radius
    group_hits = [bool(covered[groups == group].all()) for group in np.unique(groups)]
    return {"row_coverage": float(covered.mean()), "group_joint_coverage": float(np.mean(group_hits))}


def paired_group_interval(actual, predicted, baseline, groups):
    row_delta = np.abs(actual - predicted) - np.abs(actual - baseline)
    members = [row_delta[groups == group] for group in np.unique(groups)]
    sums = np.stack([values.sum(axis=0) for values in members])
    sizes = np.array([len(values) for values in members])
    random = np.random.default_rng(SEED)
    sampled = random.integers(len(members), size=(2000, len(members)))
    replicates = sums[sampled].sum(axis=1) / sizes[sampled].sum(axis=1)[:, None]
    limits = np.quantile(replicates, [.025, .975], axis=0)
    return {name: [float(limits[0, i]), float(limits[1, i])] for i, name in enumerate(TARGETS)}


def benchmark(features_file, metadata_file):
    if checksum(features_file) != FEATURE_SHA:
        raise ValueError("Features differ from the pinned DEAM Release 1 artifact")
    data = pd.read_csv(features_file)
    expected = ["song_id", "valence_mean", "valence_std", "arousal_mean", "arousal_std"]
    if data.shape != (1802, 525) or list(data.columns[:5]) != expected or not data.song_id.is_unique:
        raise ValueError("Unexpected DEAM schema")
    credits = artist_labels(metadata_file)
    keys = [artist_keys(credits.get(song_id, ())) for song_id in data.song_id]
    known = np.array([bool(key_set) for key_set in keys])
    features = data.iloc[:, 5:].to_numpy(dtype=float)[known]
    targets = data[["valence_mean", "arousal_mean"]].to_numpy(dtype=float)[known]
    if not np.isfinite(features).all() or not np.isfinite(targets).all() or not ((targets >= 1) & (targets <= 9)).all():
        raise ValueError("Invalid predictor or label value")
    groups = make_groups(features, [key_set for key_set in keys if key_set])
    development, test = split(np.arange(len(features)), groups, .2, SEED)
    fitting, calibration = split(development, groups, .2, SEED + 1)
    train, validation = split(fitting, groups, .25, SEED + 2)
    partitions = dict(train=train, validation=validation, calibration=calibration, test=test)
    partition_groups = [set(groups[rows]) for rows in partitions.values()]
    if sum(map(len, partition_groups)) != len(set.union(*partition_groups)):
        raise RuntimeError("Group leakage between splits")

    models = {
        "mean": DummyRegressor(),
        "ridge": make_pipeline(StandardScaler(), Ridge(alpha=100)),
        "extra_trees": ExtraTreesRegressor(
            n_estimators=100, min_samples_leaf=4, max_features=.4, random_state=SEED, n_jobs=2),
    }
    validation_mae = {}
    for name, model in models.items():
        model.fit(features[train], targets[train])
        validation_mae[name] = float(mean_absolute_error(targets[validation], predict(model, features[validation])))
    winner = min(validation_mae, key=validation_mae.get)
    models[winner].fit(features[fitting], targets[fitting])
    models["mean"].fit(features[fitting], targets[fitting])
    model = models[winner]
    scores = np.max(np.abs(targets[calibration] - predict(model, features[calibration])), axis=1)
    grouped_scores = sorted(float(scores[groups[calibration] == group].max())
                            for group in np.unique(groups[calibration]))
    quantile = math.ceil(.9 * (len(grouped_scores) + 1))
    if quantile > len(grouped_scores):
        raise ValueError("Too few calibration groups for a finite interval")
    radius = grouped_scores[quantile - 1]
    actual, predicted = targets[test], predict(model, features[test])
    baseline = predict(models['mean'], features[test])

    # Feature-distance proxy flags extrapolation in the DEAM feature space only.
    space = make_pipeline(StandardScaler(), PCA(n_components=20, random_state=SEED))
    basis = space.fit_transform(features[fitting])

    def distance(rows):
        delta = space.transform(features[rows])[:, None, :] - basis[None, :, :]
        return np.sqrt(np.square(delta).sum(axis=2).min(axis=1))

    threshold = float(np.quantile(distance(calibration), .95))
    accepted = distance(test) <= threshold
    uncertain_direction = np.abs(predicted - 5) <= radius
    return {
        "feature_sha256": FEATURE_SHA,
        "metadata_sha256": checksum(metadata_file),
        "sklearn": sklearn.__version__,
        "seed": SEED,
        "rows_excluded_without_artist": int((~known).sum()),
        "splits": {name: {"rows": len(rows), "groups": len(set(groups[rows]))}
                   for name, rows in partitions.items()},
        "validation_mae": validation_mae,
        "selected": winner,
        "holdout_baseline": metrics(actual, baseline),
        "selected_minus_baseline_mae_group_bootstrap_ci95": paired_group_interval(actual, predicted, baseline, groups[test]),
        "holdout_selected": metrics(actual, predicted),
        "calibration": {"nominal": .9, "radius_1_to_9_scale": radius, **coverage(actual, predicted, radius, groups[test])},
        "feature_distance": {
            "calibration_percentile": .95, "threshold": threshold, "holdout_withheld": int((~accepted).sum()),
            "accepted_metrics": metrics(actual[accepted], predicted[accepted]) if accepted.sum() >= 2 else None,
        },
        "direction_withheld_due_to_uncertainty_or_distance": {
            target: int(np.sum(uncertain_direction[:, i] | ~accepted))
            for i, target in enumerate(TARGETS)
        },
        "limitations": [
            "Reused DEAM corpus with a deterministic internal split. No independent artist-alias, audio-fingerprint or external validation.",
            "Distance percentile is an abstention proxy. Out-of-distribution detection is unvalidated.",
            "No waveform extraction, model export, catalog inference or evidence of listener benefit.",
        ],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("features", type=Path)
    parser.add_argument("metadata", type=Path)
    parser.add_argument("--noncommercial-research", action="store_true")
    args = parser.parse_args()
    if not args.noncommercial_research:
        parser.error("Confirm that the data use is within the DEAM noncommercial research terms")
    with threadpool_limits(limits=2):
        print(json.dumps(benchmark(args.features, args.metadata), indent=2, allow_nan=False))
