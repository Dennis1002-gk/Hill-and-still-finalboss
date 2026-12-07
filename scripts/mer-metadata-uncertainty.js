"use strict";
const fs=require("node:fs");
const {parseCSV}=require("./mer-shadow-bridge.js");
function run(rows){
 const features=["Danceability","Energy","Loudness","Speechiness","Acousticness","Instrumentalness","Liveness","Tempo","Duration_ms"];
 const number=(r,k)=>r[k]!==""&&r[k]!=null&&Number.isFinite(Number(r[k]));
 const valid=(r,k)=>number(r,k)&&Number(r[k])>=0&&Number(r[k])<=1;
 const targets=["pmemo_valence","pmemo_arousal"];
 const eligible=rows.filter(r=>r.status==="UNIQUE_ALBUM_MATCH"&&r.album_match==="YES"&&r.feature_conflict==="NO"&&r.spotify_id&&r.pmemo_id&&features.every(k=>number(r,k))&&[...targets,"Valence","Energy","Danceability","Speechiness","Acousticness","Instrumentalness","Liveness"].every(k=>valid(r,k))&&+r.Tempo>0&&+r.Duration_ms>0);
 const counts=(arr,key)=>{const c=new Map();for(const r of arr)c.set(r[key],(c.get(r[key])||0)+1);return c};
 const pc=counts(eligible,"pmemo_id"),sc=counts(eligible,"spotify_id");
 const data=eligible.filter(r=>pc.get(r.pmemo_id)===1&&sc.get(r.spotify_id)===1);
 // Group normalized credit strings and identifiable collaborator tokens. Aliases not resolved.
 const norm=s=>s.normalize("NFKC").toLowerCase().replace(/\s+/g," ").trim();
 const tokens=r=>[...new Set([r.pmemo_artist,r.spotify_artist].flatMap(s=>[norm(s),...norm(s).split(/;|,|\s+(?:feat\.?|ft\.?|featuring|with|&|x)\s+/g).map(norm)]).filter(Boolean))];
 const parent=data.map((_,i)=>i);
 function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
 const seen=new Map();
 for(let i=0;i<data.length;i++)for(const t of tokens(data[i])){if(seen.has(t))parent[root(i)]=root(seen.get(t));else seen.set(t,i)}
 const groups=new Map();data.forEach((r,i)=>{const k=root(i);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)});
 const g=[...groups.values()].sort((a,b)=>b.length-a.length||a[0].pmemo_id.localeCompare(b[0].pmemo_id));
 const folds=Array.from({length:5},()=>[]);
 for(const group of g){const f=folds.reduce((a,b)=>b.length<a.length?b:a);f.push(...group)}
 const configs=[{name:"no_source_valence",keys:features},{name:"reduced_no_source_valence",keys:["Energy","Tempo","Loudness","Acousticness"]},{name:"with_source_valence",keys:[...features,"Valence"]}];
 const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
 const clamp=x=>Math.max(0,Math.min(1,x));
 function fit(train,keys,target){
   const means=keys.map(k=>avg(train.map(r=>+r[k]))),std=keys.map((k,i)=>Math.sqrt(avg(train.map(r=>(+r[k]-means[i])**2)))||1);
   const vector=r=>keys.map((k,i)=>(+r[k]-means[i])/std[i]);
   const x=train.map(vector),mu=avg(train.map(r=>+r[target])),n=keys.length;
   const mat=Array.from({length:n},(_,i)=>Array.from({length:n+1},(_,j)=>j===n?x.reduce((s,v,k)=>s+v[i]*(+train[k][target]-mu),0):x.reduce((s,v)=>s+v[i]*v[j],0)+(i===j?10:0)));
   for(let i=0;i<n;i++){let pivot=i;for(let j=i+1;j<n;j++)if(Math.abs(mat[j][i])>Math.abs(mat[pivot][i]))pivot=j;[mat[i],mat[pivot]]=[mat[pivot],mat[i]];const d=mat[i][i];for(let j=i;j<=n;j++)mat[i][j]/=d;for(let k=0;k<n;k++)if(k!==i){const v=mat[k][i];for(let j=i;j<=n;j++)mat[k][j]-=v*mat[i][j]}}
   const beta=mat.map(r=>r[n]);return r=>clamp(mu+vector(r).reduce((s,v,i)=>s+v*beta[i],0));
 }

 const out=[];
 // Outer group fold held out; next fold calibration; other three train.
 // Score is max absolute error within each calibration artist group.
 for(let i=0;i<5;i++){
 const test=folds[i],cal=folds[(i+1)%5],train=folds.flatMap((f,j)=>j===i||j===(i+1)%5?[]:f);
 const tg=new Set(train.flatMap(tokens)),cg=new Set(cal.flatMap(tokens));
 if(test.some(r=>tokens(r).some(t=>tg.has(t)||cg.has(t)))||cal.some(r=>tokens(r).some(t=>tg.has(t))))throw Error("split leakage");
 const calIds=new Set(cal.map(r=>r.pmemo_id));const calGroups=g.filter(group=>group.every(r=>calIds.has(r.pmemo_id)));
 for(const target of targets)for(const config of configs.filter(c=>c.name!=="with_source_valence")){
 const predict=fit(train,config.keys,target);
 const scores=calGroups.map(group=>Math.max(...group.map(r=>Math.abs(predict(r)-Number(r[target]))))).sort((a,b)=>a-b);
 const idx=Math.ceil((scores.length+1)*0.9)-1;
 const q=idx>=scores.length?1:scores[idx];
 const mins=config.keys.map(k=>Math.min(...train.map(r=>+r[k]))),maxs=config.keys.map(k=>Math.max(...train.map(r=>+r[k])));
 for(const row of test){const y=+row[target],pred=predict(row),lo=clamp(pred-q),hi=clamp(pred+q),outside=config.keys.filter((k,j)=>+row[k]<mins[j]||+row[k]>maxs[j]);out.push({fold:i,pmemo_id:row.pmemo_id,target,model:config.name,pred,lo,hi,actual:y,covered:y>=lo&&y<=hi,range_flag:outside.length>0,range_features:outside.join(";"),train_n:train.length,cal_group_n:scores.length,q})}
 }
 }
 const summary={n:data.length,artist_groups:g.length,nominal_coverage:0.9,metrics:{}};
 for(const target of targets)for(const c of configs.filter(c=>c.name!=="with_source_valence")){
 const p=out.filter(r=>r.target===target&&r.model===c.name),inside=p.filter(r=>!r.range_flag);
 summary.metrics[target+"_"+c.name]={n:p.length,mae:avg(p.map(r=>Math.abs(r.pred-r.actual))),coverage:avg(p.map(r=>+r.covered)),mean_width:avg(p.map(r=>r.hi-r.lo)),range_flags:p.length-inside.length,inside_n:inside.length,inside_coverage:inside.length?avg(inside.map(r=>+r.covered)):null,cal_groups_by_fold:[0,1,2,3,4].map(i=>p.find(r=>r.fold===i).cal_group_n)};
 }
 return {summary,rows:out};
}
const result=run(parseCSV(fs.readFileSync("data/v3/mer_pmemo_spotify_candidates.csv","utf8")));
console.log(JSON.stringify(result.summary,null,2));if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2));
