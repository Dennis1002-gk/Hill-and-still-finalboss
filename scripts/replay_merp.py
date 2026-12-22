"""Research replay of trusted V7 package on recovered MERP archive; no fitting.
Place alongside audio_features.py and predict_v7.py from existing V7 package.
Inputs: joined MERP archive suffix, archived MERP result ZIP, unified result ZIP,
trusted V7 model, private output directory. Does not publish predictions or audio.
"""
import io,json,hashlib,zipfile,pathlib,sys
import numpy as np,pandas as pd,soundfile as sf,joblib
from threadpoolctl import threadpool_limits
from audio_features import extract
from predict_v7 import predict_features

def run(tail, prior, unified, model, out):
 assert hashlib.sha256(model.read_bytes()).hexdigest()=='1924025d74a82364f2846d842ed1cda8182662f4b8c6dcbabe57ee71318afad2'
 b=joblib.load(model)
 with zipfile.ZipFile(prior) as z:
  identity=pd.read_csv(z.open('audio_audit.csv')).set_index('song_id');old=pd.read_csv(z.open('v7_predictions.csv'))
 with zipfile.ZipFile(unified) as z:compare=pd.read_csv(z.open('predictions.csv'))
 old=old[old.alignment_start_s==16];compare=compare[compare.alignment_start_s==16];rows=[];recordings=[];withheld=[]
 with threadpool_limits(limits=1),zipfile.ZipFile(tail) as z:
  for info in z.infolist():
   if info.header_offset<0 or not info.filename.endswith('.wav'):continue
   sid=pathlib.Path(info.filename).stem
   if sid.startswith('deam_') or sid not in identity.index:continue
   raw=z.read(info);h=hashlib.sha256(raw).hexdigest()
   if h!=identity.loc[sid,'audio_sha256']:withheld.append(sid);continue
   track=old[old.song_id==sid];n=0
   with sf.SoundFile(io.BytesIO(raw)) as f:
    sr=f.samplerate;dur=len(f)/sr;assert abs(dur-identity.loc[sid,'duration_s'])<1e-6
    for a in track.to_dict('records'):
     f.seek(round(a['start_s']*sr));x=f.read(45*sr,dtype='float32',always_2d=True);assert len(x)==45*sr
     buf=io.BytesIO();sf.write(buf,x,sr,format='WAV',subtype='FLOAT');pred=predict_features(extract(buf.getvalue()),b)
     v={'song_id':sid,'start_s':a['start_s'],'ood':pred['out_of_distribution_flag'],'old_ood':a['ood']}
     for k in ['valence','arousal']:
      v[k+'_actual']=a[k+'_actual'];v.update({k+'_'+key:value for key,value in pred['emotion'][k].items()});v[k+'_diff']=abs(v[k+'_estimate']-a[k+'_estimate'])
     rows.append(v);n+=1
   recordings.append(dict(song_id=sid,sha256=h,clips=n));print('replayed',sid,n,flush=True)
 d=pd.DataFrame(rows).merge(compare[['song_id','start_s','pooled_valence','pooled_arousal','pooled_baseline_valence','pooled_baseline_arousal']],on=['song_id','start_s'],validate='one_to_one');assert len(d)==len(rows) and not d.isna().any().any()
 for k in ['valence','arousal']:
  for m,col in [('v7',k+'_estimate'),('ridge','pooled_'+k),('base','pooled_baseline_'+k)]:d[k+'_'+m+'_abs']=abs(d[col]-d[k+'_actual'])
  d[k+'_covered']=(d[k+'_actual']>=d[k+'_lower'])&(d[k+'_actual']<=d[k+'_upper']);d[k+'_direction']=(d[k+'_lower']>.5)|(d[k+'_upper']<.5)
 d['joint']=d.valence_covered&d.arousal_covered
 def stats(s):
  if s.empty:return None
  result=dict(clips=len(s),songs=s.song_id.nunique(),joint_clip_coverage=float(s.joint.mean()),joint_song_coverage=float(s.groupby('song_id').joint.all().mean()));rng=np.random.default_rng(42)
  for k in ['valence','arousal']:
   g=s.groupby('song_id')[[k+'_'+m+'_abs' for m in ['v7','ridge','base']]].mean();arr=g.to_numpy();idx=rng.integers(0,len(g),size=(10000,len(g)))
   result[k]=dict(mae=dict(zip(['v7','ridge','baseline'],arr.mean(0).tolist())),v7_minus_baseline_ci95=np.quantile((arr[:,0]-arr[:,2])[idx].mean(1),[.025,.975]).tolist(),ridge_minus_baseline_ci95=np.quantile((arr[:,1]-arr[:,2])[idx].mean(1),[.025,.975]).tolist(),directional_clips=int(s[k+'_direction'].sum()),marginal_clip_coverage=float(s[k+'_covered'].mean()))
  return result
 report=dict(recovered_exact_sha_recordings=len(recordings),without_eligible_45s_window=sum(x['clips']==0 for x in recordings),withheld=withheld,max_difference_from_prior_predictions=float(d[['valence_diff','arousal_diff']].max().max()),ood_flag_mismatches=int((d.ood!=d.old_ood).sum()),all=stats(d),non_ood=stats(d[~d.ood]),ood_clips=int(d.ood.sum()),recordings=recordings)
 out.mkdir(parents=True,exist_ok=True)
 d.to_csv(out/'merp_replay_private.csv',index=False);(out/'merp_replay_summary.json').write_text(json.dumps(report,indent=2,allow_nan=False));print(json.dumps({k:v for k,v in report.items() if k!='recordings'},indent=2))
if __name__=='__main__':run(*map(pathlib.Path,sys.argv[1:]))
