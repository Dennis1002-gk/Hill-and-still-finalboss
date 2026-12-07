"""Offline DEAM valence/arousal baseline; requires authorized, matched features."""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
import pandas as pd
import sklearn
from sklearn.dummy import DummyRegressor
from sklearn.linear_model import Ridge
from sklearn.ensemble import RandomForestRegressor
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.model_selection import GroupShuffleSplit, GroupKFold, cross_val_score
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

TARGETS = ['valence_mean', 'arousal_mean']


def train(table, feature_names, group_col, seed=42):
    if not feature_names or len(feature_names) != len(set(feature_names)):
        raise ValueError('Explicit unique feature columns required')
    forbidden = ('valence', 'arousal', 'label', 'target', 'rating', 'annotat', 'song_id', 'artist', 'recording_id', 'track_id', 'genre', 'title', 'split', 'fold')
    if any(f == group_col or any(k in f.lower() for k in forbidden) for f in feature_names):
        raise ValueError('Potential target or identity leakage in features')
    if table['song_id'].isna().any() or table['song_id'].duplicated().any():
        raise ValueError('Expected one unique song_id per row')
    if table[group_col].isna().any() or table[group_col].astype(str).str.strip().eq('').any():
        raise ValueError('Missing split group')
    y = table[TARGETS].apply(pd.to_numeric, errors='raise').to_numpy(float)
    if not np.isfinite(y).all() or ((y < 1) | (y > 9)).any():
        raise ValueError('Targets must be DEAM static scores in [1,9]')
    X = table[feature_names].apply(pd.to_numeric, errors='raise').replace([np.inf, -np.inf], np.nan)
    groups = table[group_col].astype(str).to_numpy()
    if len(set(groups)) < 10:
        raise ValueError('At least ten independent groups required')
    tr, te = next(GroupShuffleSplit(n_splits=1, test_size=.2, random_state=seed).split(X, y, groups))
    if len(set(groups[tr])) < 4 or len(te) < 2:
        raise ValueError('Insufficient split data')
    assert not set(groups[tr]) & set(groups[te])
    cv = GroupKFold(n_splits=4)
    candidates = {
        'mean': make_pipeline(SimpleImputer(strategy='median'), DummyRegressor()),
        'ridge': make_pipeline(SimpleImputer(strategy='median'), StandardScaler(), Ridge(alpha=10)),
        'forest': make_pipeline(SimpleImputer(strategy='median'), RandomForestRegressor(n_estimators=100, min_samples_leaf=5, random_state=seed, n_jobs=1)),
    }
    metrics = {}
    for name, model in candidates.items():
        scores = cross_val_score(model, X.iloc[tr], y[tr], groups=groups[tr], cv=cv, scoring='neg_mean_absolute_error', error_score='raise')
        metrics[name] = {'cv_mae': float(-scores.mean())}
    winner = min(metrics, key=lambda k: metrics[k]['cv_mae'])
    # Test the preselected winner and the mean baseline only; no test-based selection.
    for name in dict.fromkeys(['mean', winner]):
        model = candidates[name].fit(X.iloc[tr], y[tr])
        pred = np.clip(model.predict(X.iloc[te]), 1, 9)
        metrics[name]['holdout'] = {target: {'mae': float(mean_absolute_error(y[te, i], pred[:, i])), 'rmse': float(np.sqrt(mean_squared_error(y[te, i], pred[:, i]))), 'r2': float(r2_score(y[te, i], pred[:, i]))} for i, target in enumerate(TARGETS)}
    return {'selected_by_training_cv': winner, 'metrics': metrics, 'rows': len(table), 'train_rows': len(tr), 'test_rows': len(te), 'train_groups': len(set(groups[tr])), 'test_groups': len(set(groups[te])), 'group_column': group_col, 'seed': seed, 'target_scale': '1-9', 'features': feature_names, 'test_song_ids': table.iloc[te]['song_id'].astype(str).tolist(), 'sklearn_version': sklearn.__version__}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--csv', required=True, type=Path)
    p.add_argument('--feature-list', required=True, type=Path, help='Reviewed JSON array of acoustic columns only')
    p.add_argument('--group-col', required=True, help='Verified recording/artist group; song_id alone is only song-level split')
    p.add_argument('--output', required=True, type=Path)
    p.add_argument('--authorized', action='store_true', help='Confirm data rights and feature/label linkage have been checked')
    args = p.parse_args()
    if not args.authorized:
        p.error('Confirm data authorization before running')
    df = pd.read_csv(args.csv)
    features = json.loads(args.feature_list.read_text())
    report = train(df, features, args.group_col)
    report['input_sha256'] = hashlib.sha256(args.csv.read_bytes()).hexdigest()
    report['split_limitation'] = 'Song-level only; artist overlap not ruled out' if args.group_col == 'song_id' else 'Group isolation depends on correctness of supplied group mapping'
    args.output.write_text(json.dumps(report, indent=2, allow_nan=False))

if __name__ == '__main__':
    main()
