"""Reproduce HILL AND STILL's DEAM Release 1 benchmark (noncommercial research)."""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
import pandas as pd
import sklearn
from threadpoolctl import threadpool_limits
from sklearn.model_selection import GroupShuffleSplit, GroupKFold, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import Ridge
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import RandomForestRegressor, ExtraTreesRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

SHA256 = 'f09044497e415fe22b999051cdee59d479db2486f73f896603ae4f7fe73c0ff6'

def benchmark(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA256:
        raise ValueError('Input differs from pinned Release 1')
    df = pd.read_csv(path)
    assert df.shape == (1802, 525)
    assert list(df.columns[:5]) == ['song_id','valence_mean','valence_std','arousal_mean','arousal_std']
    assert df.song_id.is_unique and not df.isna().any().any()
    features = df.iloc[:,5:]
    X = features.to_numpy()
    y = df[['valence_mean','arousal_mean']].to_numpy()
    assert np.isfinite(X).all() and np.isfinite(y).all() and ((y>=1)&(y<=9)).all()
    groups = pd.util.hash_pandas_object(features,index=False).to_numpy()
    tr,te = next(GroupShuffleSplit(n_splits=1,test_size=.2,random_state=42).split(X,y,groups))
    assert not set(groups[tr]) & set(groups[te])
    models = {
        'mean': DummyRegressor(),
        'ridge': make_pipeline(StandardScaler(),Ridge(alpha=10)),
        'ridge100': make_pipeline(StandardScaler(),Ridge(alpha=100)),
        'forest': RandomForestRegressor(n_estimators=100,min_samples_leaf=5,max_features=.20,random_state=42,n_jobs=2),
        'extra_trees': ExtraTreesRegressor(n_estimators=100,min_samples_leaf=4,max_features=.4,random_state=42,n_jobs=2)
    }
    cv = GroupKFold(n_splits=4)
    scores = {}
    results = {}
    with threadpool_limits(limits=2):
        for name, model in models.items():
            scores[name] = float(-cross_val_score(model,X[tr],y[tr],groups=groups[tr],cv=cv,scoring='neg_mean_absolute_error',error_score='raise').mean())
        winner = min(scores,key=scores.get)
        for name in dict.fromkeys(['mean',winner]):
            pred = np.clip(models[name].fit(X[tr],y[tr]).predict(X[te]),1,9)
            results[name] = {target:{'mae':float(mean_absolute_error(y[te,i],pred[:,i])),'rmse':float(np.sqrt(mean_squared_error(y[te,i],pred[:,i]))),'r2':float(r2_score(y[te,i],pred[:,i]))} for i,target in enumerate(['valence','arousal'])}
    return {'input_sha256':SHA256,'rows':len(df),'features':X.shape[1],'exact_feature_groups':len(set(groups)),'train_rows':len(tr),'test_rows':len(te),'seed':42,'sklearn':sklearn.__version__,'pandas':pd.__version__,'cv_mae':scores,'winner':winner,'holdout':results,'test_song_ids':df.iloc[te].song_id.tolist(),'limitation':'Exact duplicate vectors grouped; artist and near-duplicate separation unverified. No evidence of listener benefit or transfer to HS catalog.'}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('csv',type=Path)
    p.add_argument('output',type=Path)
    p.add_argument('--noncommercial-research',action='store_true')
    args=p.parse_args()
    if not args.noncommercial_research: p.error('Confirm noncommercial research use and source terms')
    args.output.write_text(json.dumps(benchmark(args.csv),indent=2,allow_nan=False))
