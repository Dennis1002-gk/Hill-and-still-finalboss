"""Reproduce research-only feature audit and artist-group split.
Inputs are trusted project files, not downloaded or redistributed by this script.
"""
import io,zipfile,hashlib,json,sys,re,unicodedata
from pathlib import Path
import pandas as pd,numpy as np
from sklearn.model_selection import GroupShuffleSplit
from sklearn.base import clone
from sklearn.metrics import r2_score
from threadpoolctl import threadpool_limits
import joblib
from feature_bridge import schema,aggregate

R=Path(sys.argv[1]); REF=Path(sys.argv[2]); p=R/'DEAM_part_004.zip'
cols,bases=schema(REF); ref=pd.read_csv(REF).set_index('song_id')
rows=[]
with zipfile.ZipFile(p) as outer: b=outer.read('original_zip.part004')
with zipfile.ZipFile(io.BytesIO(b)) as z:
    infos=[x for x in z.infolist() if x.header_offset>=0 and re.fullmatch(r'features/\d+\.csv',x.filename)]
    for x in infos:
        d=pd.read_csv(io.BytesIO(z.read(x)),sep=';'); sid=int(Path(x.filename).stem)
        actual=aggregate(d,cols,bases,ddof=1).iloc[0].to_numpy()
        target=ref.loc[sid,cols].to_numpy(float)
        rows.append({'id':sid,'frames':len(d),'regular_from_zero':bool(np.allclose(d.frameTime,np.arange(len(d))*.5)),'matching':int(np.isclose(actual,target,rtol=1e-5,atol=1e-7).sum()),'max_abs_error':float(abs(actual-target).max())})
meta=R/'HILL_AND_STILL_V3_DEAM_complete.csv'
m=pd.read_csv(meta).set_index('deam_id').reindex(ref.index)
def norm(x):return re.sub(r'\s+',' ',unicodedata.normalize('NFKC',str(x)).casefold()).strip()
artist=m.artist.fillna('').map(norm);X=ref[cols];g=pd.util.hash_pandas_object(X,index=False).to_numpy()
tr,te=next(GroupShuffleSplit(n_splits=1,test_size=.2,random_state=42).split(X,groups=g))
shared=(set(artist.iloc[tr])&set(artist.iloc[te]))-{''}
parents=list(range(len(X)))
def root(i):
    while parents[i]!=i:parents[i]=parents[parents[i]];i=parents[i]
    return i
seen={}
for i,(ar,h) in enumerate(zip(artist,g)):
    for key in [('v',int(h))]+([('a',ar)] if ar else []):
        if key in seen:parents[root(i)]=root(seen[key])
        else:seen[key]=i
components=np.array([root(i) for i in range(len(X))])
a,b=next(GroupShuffleSplit(n_splits=1,test_size=.2,random_state=42).split(X,groups=components))
assert not((set(artist.iloc[a])&set(artist.iloc[b]))-{''})
assert not(set(g[a])&set(g[b]))
report={'archive_sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'metadata_sha256':hashlib.sha256(meta.read_bytes()).hexdigest(),'accessible_feature_csvs':len(rows),'all_520_match':sum(r['matching']==520 for r in rows),'matching_values':sum(r['matching'] for r in rows),'max_abs_error':max(r['max_abs_error'] for r in rows),'total_windows':sum(r['frames'] for r in rows),'irregular_timestamps':sum(not r['regular_from_zero'] for r in rows),'old_test_rows_with_train_artist':int(artist.iloc[te].isin(shared).sum()),'shared_named_artists':len(shared),'artist_names':len(set(artist)-{''}),'missing_artist':int((artist=='').sum()),'anchors':rows}
(R/'feature_artist_audit.json').write_text(json.dumps(report,indent=2)+'\n')
np.savez(R/'artist_split.npz',train=a,test=b,groups=components)
# Fit architecture afresh. Never reuse fitted weights across the new split.
v2=joblib.load(sys.argv[3]);assert v2['features']==cols
model=clone(v2['models'][0]);y=ref[['valence_mean','arousal_mean']].to_numpy();X=X.to_numpy()
with threadpool_limits(limits=2):
    model.fit(X[a],y[a]);pred=np.clip(model.predict(X[b]),1,9)
def metrics(pred):
    e=pred-y[b];return {'mae':np.abs(e).mean(0).tolist(),'mean_mae':float(np.abs(e).mean()),'r2':r2_score(y[b],pred,multioutput='raw_values').tolist()}
r={'train_rows':len(a),'test_rows':len(b),'train_groups':len(set(components[a])),'test_groups':len(set(components[b])),'baseline':metrics(np.broadcast_to(y[a].mean(0),y[b].shape)),'model_metrics':metrics(pred),'limitations':'Exploratory reused corpus and preselected architecture. Normalized artist strings are not full artist identity. No external validation or catalog inference.'}
(R/'artist_model_audit.json').write_text(json.dumps(r,indent=2)+'\n')
joblib.dump({'model':model,'features':cols,'targets':['valence_mean','arousal_mean'],'report':r},R/'HS_DEAM_artist_group_research.joblib',compress=3)
print(json.dumps(r,indent=2))
