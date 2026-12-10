"""Retrospective DEAM/PMEmo only; no MERP model selection."""
import sys,json,hashlib,math
from pathlib import Path
import numpy as np,pandas as pd,joblib
from sklearn.base import clone
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import make_pipeline,Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import Ridge
from lightgbm import LGBMRegressor
from threadpoolctl import threadpool_limits
SOURCES=['PMEmo','DEAM']
def harmonic(X,cols):
    out=[]
    for stat in ['mean','std','p10','median','p90']:
        p=np.maximum(0,X[:,[cols.index(f'chroma_{i}_{stat}') for i in range(12)]])
        p=p/np.maximum(p.sum(1,keepdims=True),1e-12)
        out.extend([np.sort(p,axis=1),np.column_stack([(p*np.roll(p,k,axis=1)).sum(1) for k in range(1,7)]),(-p*np.log(np.maximum(p,1e-12))).sum(1,keepdims=True)])
        if stat=='mean':
            maj=np.array([sum(p[:,(i+k)%12] for k in (0,4,7)) for i in range(12)]).T
            minor=np.array([sum(p[:,(i+k)%12] for k in (0,3,7)) for i in range(12)]).T
            out.append(np.column_stack([maj.max(1),minor.max(1),maj.max(1)-minor.max(1)]))
    return np.column_stack(out)
def main(root):
    old=joblib.load(root/'v7/model_v7.joblib');cols=old['features']
    df=pd.read_csv(root/'v6/multisource_features.csv.gz').merge(pd.read_csv(root/'v7/split_v7.csv'),on=['source','id'],validate='one_to_one')
    assert len(df)==2510 and len(cols)==139
    X=df[cols].to_numpy(float);y=df.valence.to_numpy();a=df.arousal.to_numpy();src=df.source.to_numpy();g=df.artist_group.to_numpy();sp=df.split.to_numpy()
    assert np.isfinite(X).all() and np.isfinite(y).all()
    tr=np.flatnonzero(sp=='proper_train');cal=np.flatnonzero(sp=='calibration');te=np.flatnonzero(sp=='holdout')
    assert not(set(g[tr])&set(g[cal]) or set(g[tr])&set(g[te]) or set(g[cal])&set(g[te]))
    H=harmonic(X,cols);assert H.shape==(2510,98) and np.isfinite(H).all()
    rot=X[:5].copy()
    for stat in ['mean','std','p10','median','p90']:
        ix=[cols.index(f'chroma_{i}_{stat}') for i in range(12)];rot[:,ix]=np.roll(rot[:,ix],3,axis=1)
    assert np.allclose(harmonic(rot,cols),H[:5])
    matrices={'raw':X,'aug':np.column_stack([X,H]),'invariant':np.column_stack([X[:,[i for i,c in enumerate(cols) if not c.startswith('chroma_')]],H])}
    def lgb():return LGBMRegressor(n_estimators=180,learning_rate=.035,max_depth=4,num_leaves=15,min_child_samples=25,reg_lambda=4,verbosity=-1,n_jobs=2,random_state=42)
    candidates={'V7_ET':('raw',clone(old['models']['valence'])),'ET_aug':('aug',clone(old['models']['valence'])),'ET_invariant':('invariant',clone(old['models']['valence'])),'Ridge_invariant':('invariant',make_pipeline(StandardScaler(),Ridge(alpha=100))),'LGBM_raw':('raw',lgb()),'LGBM_invariant':('invariant',lgb())}
    def weights(ix):return np.array([len(ix)/(2*np.sum(src[ix]==s)) for s in src[ix]])
    def fit(m,x,ix):
        w=weights(ix);m=clone(m)
        if isinstance(m,Pipeline):return m.fit(x[ix],y[ix],standardscaler__sample_weight=w,ridge__sample_weight=w)
        return m.fit(x[ix],y[ix],sample_weight=w)
    def metrics(ix,p):
        errs=abs(p-y[ix]);return {'by_source':{s:float(errs[src[ix]==s].mean()) for s in SOURCES},'macro':float(np.mean([errs[src[ix]==s].mean() for s in SOURCES]))}
    groups=[tr[src[tr]==s] for s in SOURCES];split=[list(GroupKFold(3).split(ix,groups=g[ix])) for ix in groups];folds=[]
    for i in range(3):
        u=np.concatenate([groups[j][split[j][i][0]] for j in range(2)]);v=np.concatenate([groups[j][split[j][i][1]] for j in range(2)]);assert not set(g[u])&set(g[v]);folds.append((u,v))
    cv={}
    with threadpool_limits(limits=2):
        for name,(mode,m) in candidates.items():
            p=np.full(len(df),np.nan);x=matrices[mode]
            for u,v in folds:p[v]=np.clip(fit(m,x,u).predict(x[v]),0,1)
            cv[name]=metrics(tr,p[tr]);print(name,cv[name],flush=True)
        selected=min(cv,key=lambda k:cv[k]['macro']);print('selected',selected,flush=True)
        mode,m=candidates[selected];x=matrices[mode];model=fit(m,x,tr);p=np.clip(model.predict(x),0,1);baseline=np.clip(old['models']['valence'].predict(X),0,1);ap=np.clip(old['models']['arousal'].predict(X),0,1)
    stats={};rng=np.random.default_rng(42)
    for s in SOURCES:
        b=cal[src[cal]==s];c=te[src[te]==s];er=np.maximum(abs(p[b]-y[b]),abs(ap[b]-a[b]));score=np.sort([er[g[b]==k].max() for k in np.unique(g[b])]);rank=math.ceil((len(score)+1)*.9);r=float(score[rank-1]) if rank<=len(score) else 1.
        e=abs(p[c]-y[c]);eb=abs(baseline[c]-y[c]);joint=(e<=r)&(abs(ap[c]-a[c])<=r);delta=pd.DataFrame({'g':g[c],'diff':e-eb}).groupby('g')['diff'].mean().to_numpy();bs=delta[rng.integers(0,len(delta),size=(10000,len(delta)))].mean(1)
        stats[s]={'n':len(c),'groups':len(delta),'V7_valence_mae':float(eb.mean()),'candidate_valence_mae':float(e.mean()),'artist_macro_mae_delta_ci95':np.quantile(bs,[.025,.975]).tolist(),'joint_radius':r,'old_joint_radius':old['radii'][s],'joint_artist_coverage':float(np.mean([joint[g[c]==k].all() for k in np.unique(g[c])]))}
    report={'train':len(tr),'calibration':len(cal),'test_rows':len(te),'source_counts':df.source.value_counts().to_dict(),'raw_features':len(cols),'derived_features':H.shape[1],'rotation_test':True,'cv':cv,'selected':selected,'test':stats,'test_macro_V7':metrics(te,baseline[te])['macro'],'test_macro_candidate':metrics(te,p[te])['macro'],'input_sha256':{str(f.relative_to(root)):hashlib.sha256(f.read_bytes()).hexdigest() for f in [root/'v6/multisource_features.csv.gz',root/'v7/split_v7.csv',root/'v7/model_v7.joblib']},'limitations':'Retrospective V7 splits; not independent. Existing feature provenance and artist aliases not reverified. Derived pitch summaries are not melody sequences or chord labels. No MERP model selection, external predictions or production ranking.'}
    (root/'valence_experiment.json').write_text(json.dumps(report,indent=2,allow_nan=False)+'\n');print(json.dumps(report,indent=2),flush=True)
    joblib.dump({'schema':'hs_valence_research_1','base_features':cols,'mode':mode,'valence_model':model,'report':report},root/'valence_candidate.joblib',compress=3)
if __name__=='__main__':main(Path(sys.argv[1]))
