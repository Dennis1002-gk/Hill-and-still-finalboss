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
 const preds=[];
 folds.forEach((test,i)=>{
   const train=folds.flatMap((f,j)=>j===i?[]:f);
   const trainTokens=new Set(train.flatMap(tokens));if(test.some(r=>tokens(r).some(t=>trainTokens.has(t))))throw Error("artist group leakage");
   for(const target of targets){
    const models=configs.map(c=>[c.name,fit(train,c.keys,target)]),mean=avg(train.map(r=>+r[target]));
    for(const row of test){preds.push({fold:i,pmemo_id:row.pmemo_id,spotify_id:row.spotify_id,artist:row.pmemo_artist,recording_verified:row.recording_verified,target,observed:+row[target],mean_baseline:mean,raw_proxy:target==="pmemo_valence"?+row.Valence:+row.Energy,...Object.fromEntries(models.map(([name,fn])=>[name,fn(row)]))})}
   }
 });
 const metrics={};
 for(const target of targets){
   const p=preds.filter(r=>r.target===target);metrics[target]={};
   for(const k of ["mean_baseline","raw_proxy",...configs.map(c=>c.name)]){
    const mae=avg(p.map(r=>Math.abs(r[k]-r.observed))),rmse=Math.sqrt(avg(p.map(r=>(r[k]-r.observed)**2)));
    metrics[target][k]={mae,rmse,fold_mae:folds.map((_,i)=>avg(p.filter(r=>r.fold===i).map(r=>Math.abs(r[k]-r.observed))))};
   }
 }
 return {summary:{source_rows:rows.length,album_candidates:rows.filter(r=>r.status==="UNIQUE_ALBUM_MATCH").length,eligible:data.length,artist_groups:g.length,fold_sizes:folds.map(f=>f.length),recording_verified:data.filter(r=>r.recording_verified==="YES").length,ridge_alpha:10,metrics},preds};
}
const result=run(parseCSV(fs.readFileSync("data/v3/mer_pmemo_spotify_candidates.csv","utf8")));
console.log(JSON.stringify(result.summary,null,2));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2));
