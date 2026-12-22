"""Internal research pilot: already supplied recordings with candidate Pixabay source evidence.
Do not retrieve audio, train on it, redistribute it, or import these estimates into production.
Place this script next to trusted project V7 extractor, predictor and model; pass the audio folder.
"""
import io,json,hashlib,sys
from pathlib import Path
import numpy as np,soundfile as sf,joblib
from audio_features import extract
from predict_v7 import predict_features
from threadpoolctl import threadpool_limits
root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).parent.parent
sources={
'alexgrohl-electronic-stylish-rock-15045.mp3':('15045','Electronic Stylish Rock','AlexGrohl','https://pixabay.com/music/beats-electronic-stylish-rock-15045/'),
'jonasblakewood-rock-rock-music-593992.mp3':('593992','Rock - Rock Music','JonasBlakewood','https://pixabay.com/vi/music/%C4%91%C3%A1-rock-rock-music-593992/'),
'leberch-nature-piano-628034.mp3':('628034','Nature Piano','leberch','https://pixabay.com/vi/music/c%E1%BB%95-%C4%91i%E1%BB%83n-hi%E1%BB%87n-%C4%91%E1%BA%A1i-nature-piano-628034/')}
expected={
'15045':'b5962205e594d5c65e41a8a66d1c74794b76dac1c9b606ee2ec5ca61d8202d79',
'593992':'0b0cb965b579215afae4b2935575ee331b076fc3dc72fe75eb8136fa88909898',
'628034':'ea3044d78192de1f979578058dca47dae57299c856ebed838cf116bc13468267'}
model_path=Path(__file__).with_name('model_v7.joblib')
assert hashlib.sha256(model_path.read_bytes()).hexdigest()=='1924025d74a82364f2846d842ed1cda8182662f4b8c6dcbabe57ee71318afad2'
bundle=joblib.load(model_path); rows=[]
with threadpool_limits(limits=1):
 for name,(sid,title,artist,url) in sources.items():
  path=root/name; raw=path.read_bytes()
  if hashlib.sha256(raw).hexdigest()!=expected[sid]:raise ValueError('Source file hash mismatch')
  with sf.SoundFile(io.BytesIO(raw)) as f:
   sr=f.samplerate;n=len(f); win=45*sr
   if n<win:raise ValueError('Need 45 seconds')
   starts=sorted(set([0,(n-win)//2,n-win]));clips=[]
   for pos in starts:
    f.seek(pos);x=f.read(win,dtype='float32',always_2d=True);buf=io.BytesIO();sf.write(buf,x,sr,format='WAV',subtype='FLOAT'); v=extract(buf.getvalue()); p=predict_features(v,bundle)
    clips.append(dict(start_s=pos/sr,end_s=(pos+win)/sr,features=len(v)-1,status=p['status'],ood=p['out_of_distribution_flag'],emotion=None if p['out_of_distribution_flag'] else p['emotion'],distance_by_source=p['distance_by_source'],distance_threshold_by_source=p['distance_threshold_by_source']))
  accepted=[c for c in clips if not c['ood']];spread={k:float(np.ptp([c['emotion'][k]['estimate'] for c in accepted])) for k in ['valence','arousal']} if len(accepted)>=2 else None
  rows.append(dict(source_id=sid,title=title,artist=artist,source_url=url,identity_status='filename_and_source_page_candidate_not_byte_verified',sha256=hashlib.sha256(raw).hexdigest(),duration_s=n/sr,clips=clips,accepted=len(accepted),estimate_spread=spread,automatic_ranking_allowed=False))
report={'scope':'internal research smoke test on previously supplied MP3s; not ground-truth validation; overlapping excerpts not independent; source identity is provisional','tracks':len(rows),'clips':sum(len(x['clips']) for x in rows),'accepted':sum(x['accepted'] for x in rows),'automatic_ranking_allowed':False,'results':rows}
(root/'real_audio_pilot.json').write_text(json.dumps(report,indent=2,allow_nan=False)+'\n');print(json.dumps(report,indent=2))
