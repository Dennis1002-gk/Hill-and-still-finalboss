"""Local research-only analysis of explicitly authorized, exact-edition WAV files."""
import argparse, hashlib, io, json, math, re
from pathlib import Path
import numpy as np, soundfile as sf, joblib
from threadpoolctl import threadpool_limits
from audio_features import extract
from predict_v7 import predict_features

ROOT=Path(__file__).resolve().parent

def digest(data): return hashlib.sha256(data).hexdigest()
def run(manifest_path, audio_root, out):
    manifest=json.loads(Path(manifest_path).read_text(encoding='utf-8'))
    if not isinstance(manifest,list): raise ValueError('Manifest must be an array')
    ids=[r['id'] for r in manifest]
    if any(not isinstance(x,str) or not x.strip() for x in ids) or len(set(ids))!=len(ids): raise ValueError('Duplicate/invalid IDs')
    root=Path(audio_root).resolve(); model_path=ROOT/'model_v7.joblib'
    bundle=joblib.load(model_path) # Only the trusted project artifact.
    rows=[]
    with threadpool_limits(limits=1):
        for r in manifest:
            result={'id':r['id'],'status':'withheld','automatic_ranking_allowed':False}
            try:
                if r.get('authorized') is not True or not str(r.get('rights_evidence','')).strip() or r.get('recording_verified') is not True or not str(r.get('recording_evidence','')).strip(): raise ValueError('Rights and edition review required')
                p=(root/r['file']).resolve()
                if not p.is_relative_to(root) or p.suffix.lower()!='.wav': raise ValueError('Only WAV inside audio directory allowed')
                if not p.is_file() or p.stat().st_size>150_000_000: raise ValueError('Missing or oversized file')
                raw=p.read_bytes(); h=digest(raw)
                if h!=r.get('sha256'): raise ValueError('Recording hash mismatch')
                with sf.SoundFile(io.BytesIO(raw)) as f:
                    if f.format not in ('WAV','WAVEX'):raise ValueError('WAV container required')
                    sr=f.samplerate; length=len(f)
                    if not 8000<=sr<=96000 or not 1<=f.channels<=2 or length<45*sr: raise ValueError('Need at least 45 seconds, mono/stereo, supported sample rate')
                    start=r.get('start_s',0)
                    if not isinstance(start,(int,float)) or isinstance(start,bool) or not math.isfinite(start) or start<0:raise ValueError('Invalid excerpt start')
                    pos=round(start*sr)
                    if pos+45*sr>length:raise ValueError('45-second excerpt unavailable')
                    f.seek(pos); x=f.read(45*sr,dtype='float32',always_2d=True)
                if not np.isfinite(x).all():raise ValueError('Nonfinite audio')
                b=io.BytesIO();sf.write(b,x,sr,format='WAV',subtype='FLOAT'); excerpt=b.getvalue()
                estimate=predict_features(extract(excerpt),bundle)
                result.update(audio_sha256=h,excerpt_sha256=digest(excerpt),start_s=pos/sr,duration_s=45,model_schema=estimate['schema'],status=estimate['status'],ood=estimate['out_of_distribution_flag'],emotion=None if estimate['out_of_distribution_flag'] else estimate['emotion'],scope='Perceived excerpt emotion, research only; not individual listener response')
            except (ValueError,OSError,KeyError,TypeError,RuntimeError) as e: result['reason']=str(e)
            rows.append(result)
    report={'schema':'hs_audio_review_v1','model_sha256':digest(model_path.read_bytes()),'total':len(rows),'experimental_estimates':sum(x['status']=='experimental_estimate' for x in rows),'out_of_distribution':sum(x['status']=='outside_reference_distribution' for x in rows),'withheld':sum(x['status']=='withheld' for x in rows),'automatic_ranking_allowed':False,'results':rows}
    Path(out).write_text(json.dumps(report,ensure_ascii=False,indent=2,allow_nan=False)+'\n',encoding='utf-8');return report

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('manifest');p.add_argument('audio_dir');p.add_argument('out');a=p.parse_args();r=run(a.manifest,a.audio_dir,a.out);print(json.dumps({k:v for k,v in r.items() if k!='results'},indent=2))
