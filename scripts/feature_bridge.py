"""Offline 260->520 feature adapter. Never infer audio descriptors from titles.
Research output only; no production import. Review extraction compatibility independently.
"""
import argparse, hashlib, json
from pathlib import Path
import numpy as np
import pandas as pd

SUFFIXES=('__mean_over_time','__std_over_time')
REFERENCE_SHA='f09044497e415fe22b999051cdee59d479db2486f73f896603ae4f7fe73c0ff6'

def sha(path): return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def schema(ref):
    if sha(ref)!=REFERENCE_SHA: raise ValueError('Wrong reference release')
    cols=pd.read_csv(ref,nrows=0).columns[5:].tolist()
    bases=[c.removesuffix(SUFFIXES[0]) for c in cols if c.endswith(SUFFIXES[0])]
    if len(cols)!=520 or len(set(bases))!=260 or set(cols)!={b+s for b in bases for s in SUFFIXES}: raise ValueError('Wrong schema')
    return cols,bases

def aggregate(frame, cols, bases, *, ddof):
    if ddof not in (0,1): raise ValueError('Explicit ddof required')
    if frame.columns.has_duplicates or not set(bases)<=set(frame.columns): raise ValueError('Missing/duplicate descriptor')
    extra=set(frame.columns)-set(bases)
    if extra-{'name','frameTime','frameIndex','timestamp','start','end'}: raise ValueError('Unexpected descriptor')
    a=frame[bases].apply(pd.to_numeric,errors='raise').to_numpy(dtype=float)
    if a.shape[0]<2 or not np.isfinite(a).all(): raise ValueError('Too short or nonfinite')
    vals={b+s:float(v) for s,vs in zip(SUFFIXES,(a.mean(0),a.std(0,ddof=ddof))) for b,v in zip(bases,vs)}
    return pd.DataFrame([[vals[c] for c in cols]],columns=cols)

def anchor_check(reference, anchors, *, ddof):
    """No automatic compatibility approval: report errors on independently extracted anchors."""
    cols,bases=schema(reference); ref=pd.read_csv(reference).set_index('song_id')
    rows=[]; ids=set(); hashes=set()
    for song_id,path in anchors:
        sid=int(song_id); h=sha(path)
        if sid in ids or h in hashes: raise ValueError('Duplicate anchor')
        ids.add(sid);hashes.add(h)
        if sid not in ref.index: raise ValueError('Unknown anchor')
        actual=aggregate(pd.read_csv(path,sep=';'),cols,bases,ddof=ddof).iloc[0].to_numpy()
        target=ref.loc[sid,cols].to_numpy(dtype=float)
        # Relative error plus absolute error; no universal numerical tolerance assumed.
        rows.append({'song_id':sid,'feature_file_sha256':h,'max_abs_error':float(np.max(abs(actual-target))), 'median_symmetric_relative_error':float(np.median(abs(actual-target)/np.maximum(abs(actual)+abs(target),1e-9))), 'close_columns_1e-5':int(np.isclose(actual,target,rtol=1e-5,atol=1e-7).sum())})
    return {'status':'REVIEW_REQUIRED','reference_sha256':sha(reference),'ddof':ddof,'anchors':rows,'note':'No model or catalog writes. Verify matching exact audio, window span, extractor version/config, units and rights before inference.'}

def main():
    p=argparse.ArgumentParser();p.add_argument('reference',type=Path);p.add_argument('--anchor',action='append',nargs=2,required=True,metavar=('DEAM_ID','CSV'));p.add_argument('--ddof',type=int,choices=[0,1],required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
    r=anchor_check(a.reference,a.anchor,ddof=a.ddof);a.out.write_text(json.dumps(r,indent=2,allow_nan=False)+'\n');print(json.dumps(r,indent=2))
if __name__=='__main__': main()
