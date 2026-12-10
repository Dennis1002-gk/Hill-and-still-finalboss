"""Offline research inference; never writes website catalog or infers listener outcomes."""
import argparse, hashlib, io, json, re, zipfile
from pathlib import Path
import numpy as np
import pandas as pd
import joblib

REF_SHA = 'f09044497e415fe22b999051cdee59d479db2486f73f896603ae4f7fe73c0ff6'
SUFFIXES = ('__mean_over_time', '__std_over_time')
def sha(b): return hashlib.sha256(b).hexdigest()
def features(ref):
    cols = ref.columns[5:].tolist()
    bases = [x.removesuffix(SUFFIXES[0]) for x in cols if x.endswith(SUFFIXES[0])]
    if len(cols)!=520 or len(set(bases))!=260 or set(cols)!={b+s for b in bases for s in SUFFIXES}: raise ValueError('Reference schema mismatch')
    return cols,bases

def transform(raw, cols, bases):
    d = pd.read_csv(io.BytesIO(raw), sep=';')
    if list(d.columns)!=['frameTime']+bases: raise ValueError('Original DEAM frame schema required')
    a=d[bases].to_numpy(dtype=float); t=d.frameTime.to_numpy(dtype=float)
    if len(a)<2 or not np.isfinite(a).all() or not np.isfinite(t).all(): raise ValueError('Invalid frames')
    if not np.allclose(t, np.arange(len(t))*.5, atol=1e-6, rtol=0): raise ValueError('Nonstandard timeline: manual review')
    v={b+s:float(x) for s,z in zip(SUFFIXES,(a.mean(0),a.std(0,ddof=1))) for b,x in zip(bases,z)}
    return np.array([v[c] for c in cols])

def run(ref_path, model_path, archive_path, split_path, out):
    rb=ref_path.read_bytes()
    if sha(rb)!=REF_SHA: raise ValueError('Reference SHA mismatch')
    ref=pd.read_csv(io.BytesIO(rb)); cols,bases=features(ref); lookup=ref.set_index('song_id')
    package=joblib.load(model_path) # trusted local project artifact only
    if package['features']!=cols or package['targets']!=['valence_mean','arousal_mean']: raise ValueError('Model schema mismatch')
    split=np.load(split_path,allow_pickle=False); test=set(ref.iloc[split['test']].song_id); train=set(ref.iloc[split['train']].song_id)
    if test&train or test|train!=set(ref.song_id): raise ValueError('Split invalid')
    data=[]; rejected=[]; vectors=[]; ids=[]
    with zipfile.ZipFile(archive_path) as outer: payload=outer.read('original_zip.part004')
    with zipfile.ZipFile(io.BytesIO(payload)) as z:
        for x in z.infolist():
            if x.header_offset<0 or not re.fullmatch(r'features/\d+\.csv',x.filename): continue
            sid=int(Path(x.filename).stem); raw=z.read(x)
            try: v=transform(raw,cols,bases)
            except ValueError as e: rejected.append({'deam_id':sid,'reason':str(e)}); continue
            target=lookup.loc[sid,cols].to_numpy(float)
            if not np.allclose(v,target,rtol=1e-5,atol=1e-7): raise ValueError(f'Anchor mismatch {sid}')
            vectors.append(v);ids.append(sid);data.append({'deam_id':sid,'feature_sha256':sha(raw),'partition':'test' if sid in test else 'train'})
    if not ids or len(ids)!=len(set(ids)): raise ValueError('Missing/duplicate IDs')
    model=package['model'];pred=np.clip(model.predict(np.asarray(vectors)),1,9);direct=np.clip(model.predict(lookup.loc[ids,cols].to_numpy(float)),1,9)
    for row,p,d in zip(data,pred,direct):
        row.update({'valence_1_9':float(p[0]),'arousal_1_9':float(p[1]),'direct_difference_max':float(abs(p-d).max()),'status':'DEAM_RESEARCH_ONLY'})
    idx=[i for i,s in enumerate(ids) if s in test]; test_ids=[ids[i] for i in idx]; y=lookup.loc[test_ids,['valence_mean','arousal_mean']].to_numpy(float)
    errors=abs(pred[idx]-y)
    report={'reference_sha256':sha(rb),'model_sha256':sha(model_path.read_bytes()),'archive_sha256':sha(archive_path.read_bytes()),'accepted':len(data),'rejected':rejected,'train_rows':len(data)-len(idx),'test_rows':len(idx),'max_direct_prediction_difference':float(abs(pred-direct).max()),'test_mae':errors.mean(0).tolist(),'test_mean_mae':float(errors.mean()),'status':'RESEARCH_ONLY','limitations':'Reused DEAM original pre-extracted frames, not fresh audio extraction, not independent external evaluation, not catalog predictions. Test subset is determined by archive availability.'}
    out.mkdir(parents=True,exist_ok=True); (out/'frame_inference_audit.json').write_text(json.dumps(report,indent=2,allow_nan=False)+'\n'); (out/'frame_inference_research.json').write_text(json.dumps(data,indent=2,allow_nan=False)+'\n'); print(json.dumps(report,indent=2))
    return report

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('reference',type=Path);p.add_argument('trusted_model',type=Path);p.add_argument('archive',type=Path);p.add_argument('split',type=Path);p.add_argument('out',type=Path);a=p.parse_args();run(a.reference,a.trusted_model,a.archive,a.split,a.out)
