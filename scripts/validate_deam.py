"""Research-only comparison and split calibration. No provider data or website writes."""
import hashlib,json,sys,math
from pathlib import Path
import numpy as np,pandas as pd,joblib
from sklearn.model_selection import GroupShuffleSplit
from sklearn.metrics import r2_score
from sklearn.base import clone
from threadpoolctl import threadpool_limits

def run(root):
 p=root/'deam_song_level_features.csv';sha=hashlib.sha256(p.read_bytes()).hexdigest()
 assert sha=='f09044497e415fe22b999051cdee59d479db2486f73f896603ae4f7fe73c0ff6'
 d=pd.read_csv(p);f=d.iloc[:,5:];X=f.to_numpy(); y=d[['valence_mean','arousal_mean']].to_numpy();g=pd.util.hash_pandas_object(f,index=False).to_numpy()
 tr,te=next(GroupShuffleSplit(n_splits=1,test_size=.2,random_state=42).split(X,y,g))
 a,b=next(GroupShuffleSplit(n_splits=1,test_size=.2,random_state=117).split(X[tr],y[tr],g[tr]));fit,cal=tr[a],tr[b]
 assert not(set(g[fit])&set(g[cal]) or set(g[fit])&set(g[te]) or set(g[cal])&set(g[te]))
 v1=joblib.load(root/'HS_DEAM_ExtraTrees_research_v1.joblib');v2=joblib.load(root/'HS_DEAM_research_v2.joblib');assert v1['features']==v2['features']==f.columns.tolist();assert v2['report']['selected']=='lgbm_depth5'
 def metrics(pred):
  e=pred-y[te];return {'mae':np.abs(e).mean(0).tolist(),'rmse':np.sqrt((e**2).mean(0)).tolist(),'r2':r2_score(y[te],pred,multioutput='raw_values').tolist(),'mean_mae':float(np.abs(e).mean())}
 with threadpool_limits(limits=2):
  pred1=np.clip(v1['model'].predict(X[te]),1,9);pred2=np.clip(sum(w*m.predict(X[te]) for w,m in zip(v2['weights'],v2['models'])),1,9)
  model=clone(v2['models'][0]);model.fit(X[fit],y[fit]);pc=np.clip(model.predict(X[cal]),1,9);pt=np.clip(model.predict(X[te]),1,9)
 scores=pd.DataFrame({'g':g[cal],'s':np.max(np.abs(pc-y[cal]),axis=1)}).groupby('g').s.max().sort_values().to_numpy();k=math.ceil((len(scores)+1)*.9);radius=float(scores[k-1]) if k<=len(scores) else 8.
 lo=np.maximum(1,pt-radius);hi=np.minimum(9,pt+radius);covered=(y[te]>=lo)&(y[te]<=hi);joint=pd.DataFrame({'g':g[te],'covered':covered.all(1)}).groupby('g').covered.all().mean()
 decision={}
 for j,name in enumerate(['valence','arousal']):
  high=lo[:,j]>5;low=hi[:,j]<5;dec=high|low;correct=(high&(y[te,j]>5))|(low&(y[te,j]<5));decision[name]={'definite_direction':int(dec.sum()),'withheld':int((~dec).sum()),'direction_correct':int((correct&dec).sum()),'coverage':float(dec.mean()),'direction_accuracy':float(correct[dec].mean()) if dec.any() else None}
 report={'sha256':sha,'rows':len(d),'features':len(f.columns),'fit_rows':len(fit),'calibration_rows':len(cal),'calibration_groups':len(scores),'test_rows':len(te),'test_groups':len(set(g[te])),'v1':metrics(pred1),'v2':metrics(pred2),'calibrated_candidate':metrics(pt),'joint_90_nominal_radius':radius,'observed_test_joint_group_coverage':float(joint),'observed_test_marginal_coverage':covered.mean(0).tolist(),'mean_interval_width':(hi-lo).mean(0).tolist(),'direction_abstention':decision,'limitations':'Reused DEAM heldout previously examined for V1, not independent external test. Exact-vector grouping only; artist/recording overlap unresolved. Split calibration assumes exchangeable groups; no coverage guarantee on new corpus or Hill and Still. Direction is perceived music annotation relative to neutral 5, not listener response. No catalog data predicted or deployed.'}
 (root/'deam_validation_v3.json').write_text(json.dumps(report,indent=2,allow_nan=False)+'\n');joblib.dump({'model':model,'features':f.columns.tolist(),'targets':['valence_mean','arousal_mean'],'joint_radius':radius,'report':report},root/'HS_DEAM_calibrated_research_v3.joblib',compress=3)
 print(json.dumps(report,indent=2,allow_nan=False))
if __name__=='__main__':run(Path(sys.argv[1]))
