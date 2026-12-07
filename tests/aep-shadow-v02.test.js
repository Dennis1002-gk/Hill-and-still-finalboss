"use strict";
const fs=require("node:fs"),path=require("node:path");
const old=require("../ai/aep-shadow.js"),model=require("../ai/aep-shadow-v02.js");
const {parseCSV}=require("../scripts/mer-shadow-bridge.js");
function evaluate(old,model,readiness){
 const assert=(c,m)=>{if(!c)throw Error(m)};
 let tests=0;const check=(c,m)=>{assert(c,m);tests++};
 const iv=(x,w=.12)=>({lower:Math.max(0,x-w/2),estimate:x,upper:Math.min(1,x+w/2)});
 const tr=(id,v,a,o={})=>({id,recording_id:id,artist:id,title:id,emotion:{valence:iv(v),arousal:iv(a)},ood:false,preference:.5,...o});
 const tracks=Array.from({length:12},(_,i)=>tr("id"+i,.12+i*.065,.18+i*.052));
 const args={mode:"fixture",tracks,current:[.12,.18],target:[.835,.752],steps:5};
 const p=model.plan(args),o=old.plan(args);
 check(p.path.map(t=>t.id).join()===o.path.map(t=>t.id).join(),"unchanged default route");
 const alias=tr("alias",.12,.18,{recording_id:"id0"});
 const alias2=tr("version2",.12,.18,{recording_id:"id0"});
 const dup={...args,tracks:[...tracks,alias,alias2],history:["alias"]};
 check(model.plan(dup).path.every(x=>x.recording_id!=="id0"),"alias exclusion");
 check(model.plan({...dup,history:[],excluded:["alias"]}).path.every(x=>x.recording_id!=="id0"),"alias user exclusion");
 check(model.replan(args,{stop:false,comfortable:true,played_ids:["id0"],current:[.3,.4],remaining_steps:1}).path.length===1,"one remaining");
 check(model.replan(args,{stop:false,comfortable:true,played_ids:["id0"],current:[.3,.4],remaining_steps:0}).status==="SESSION_COMPLETE","session complete");
 check(model.replan(args,{stop:true,comfortable:true,played_ids:[]}).status==="STOPPED","stop");
 check(model.replan(args,{stop:false,comfortable:false,played_ids:[]}).status==="STOPPED","uncomfortable");
 check(model.plan({...args,tracks:[]}).status==="NO_ELIGIBLE_TRACKS","empty");
 check(model.plan({...args,tracks:tracks.slice(0,2)}).status==="PREVIEW_PARTIAL","shortage");
 check(model.plan({...args,tracks:[...tracks,tr("ood",.12,.18,{ood:true})]}).path.every(t=>t.id!=="ood"),"ood");
 check(model.plan({...args,tracks:tracks.slice().reverse()}).path.map(t=>t.id).join()===p.path.map(t=>t.id).join(),"determinism");
 check(new Set(p.path.map(x=>x.artist)).size===p.path.length,"artist distinct");
 check(new Set(p.path.map(x=>x.recording_id)).size===p.path.length,"recording distinct");
 let rejected=false;try{model.plan({...args,trialWeights:{target:1,transition:1,uncertainty:0,preference:0}})}catch{rejected=true}check(rejected,"bad weights");
 rejected=false;try{model.plan({...args,mode:"catalog",readiness,trialWeights:{target:1,transition:0,uncertainty:0,preference:0}})}catch{rejected=true}check(rejected,"catalog weights immutable");
 const real=readiness.map(r=>tr(r.HS_ID,.5,.5,{recording_reviewed:true,playback_verified:true,rights_verified:true,suitability_verified:true,independent_validation_approved:true,audio_sha256:"a".repeat(64),provenance_reference:"synthetic evidence"}));
 check(model.plan({...args,mode:"catalog",readiness,tracks:real}).eligible===0,"catalog fail closed");
 const configs=[["v01",.55,.25,.15,.05],["target_heavy",.70,.15,.10,.05],["smooth",.40,.40,.15,.05],["uncertainty",.40,.20,.35,.05],["preference",.40,.25,.15,.20],["balanced",.45,.30,.20,.05]].map(([name,target,transition,uncertainty,preference])=>({name,w:{target,transition,uncertainty,preference}}));
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])/Math.SQRT2;
 const point=t=>[t.emotion.valence.estimate,t.emotion.arousal.estimate];
 function scenarios(seed,n){
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  return Array.from({length:n},(_,j)=>{
    const current=[rnd(),rnd()],target=[rnd(),rnd()];
    const pool=Array.from({length:24},(_,i)=>{
      const v=rnd(),a=rnd(),w=.04+.66*rnd();
      return tr("s"+i,v,a,{artist:"artist"+(i%16),recording_id:"rec"+(i%21),emotion:{valence:iv(v,w),arousal:iv(a,w)},preference:rnd(),ood:rnd()<.08});
    });
    return {mode:"fixture",current,target,tracks:pool,steps:5,beamWidth:12};
  });
 }
 function metrics(p,inp){
  const last=p.path[p.path.length-1],points=p.path.map(point);
  return {waypoint:p.path.reduce((s,t)=>s+t.components.target,0)/p.path.length,endpoint:distance(point(last),inp.target),max_jump:Math.max(...points.map((x,i)=>distance(x,i?points[i-1]:inp.current))),width:p.path.reduce((s,t)=>s+t.components.uncertainty,0)/p.path.length,preference:1-p.path.reduce((s,t)=>s+t.components.preference,0)/p.path.length,complete:Number(p.path.length===inp.steps)};
 }
 function bench(cases){return configs.map(({name,w})=>{
  const sum={waypoint:0,endpoint:0,max_jump:0,width:0,preference:0,complete:0};
  for(const inp of cases){const p=model.plan({...inp,trialWeights:w});assert(p.path.length,"empty benchmark");const m=metrics(p,inp);for(const k in sum)sum[k]+=m[k]}
  return {name,weights:w,...Object.fromEntries(Object.entries(sum).map(([k,v])=>[k,+(v/cases.length).toFixed(6)]))};
 })}
 const dev=bench(scenarios(20261207,100)),evals=bench(scenarios(98431,100));
 // Evaluate default beam approximation against exact enumeration for small fixtures.
 let gaps=[],count=0;
 for(const inp of scenarios(517,24)){
   const tiny={...inp,tracks:inp.tracks.filter(x=>!x.ood).slice(0,8),steps:4,beamWidth:24};
   const bp=model.plan(tiny);let best=Infinity;
   function dfs(path,prev,cost,records,artists){
     const i=path.length;if(i===tiny.steps){best=Math.min(best,cost);return}
     const alpha=i/(tiny.steps-1),way=tiny.current.map((v,j)=>v+alpha*(tiny.target[j]-v));
     for(const t of tiny.tracks){if(records.has(t.recording_id)||artists.has(t.artist))continue;const q=point(t),width=((t.emotion.valence.upper-t.emotion.valence.lower)+(t.emotion.arousal.upper-t.emotion.arousal.lower))/2;
       dfs([...path,t],q,cost+.55*distance(q,way)+.25*distance(q,prev)+.15*width+.05*(1-t.preference),new Set([...records,t.recording_id]),new Set([...artists,t.artist]));}
   }
   dfs([],tiny.current,0,new Set(),new Set());assert(Number.isFinite(best),"no oracle route");const gap=Math.max(0,bp.cost-best);gaps.push(gap);if(gap<1e-10)count++;
 }
 return {tests,actual_catalog_rows:readiness.length,actual_catalog_eligible:0,development:{n:100,seed:20261207,results:dev},evaluation:{n:100,seed:98431,results:evals},oracle:{n:24,exact_matches:count,mean_absolute_cost_gap:gaps.reduce((s,v)=>s+v,0)/gaps.length,max_absolute_cost_gap:Math.max(...gaps)}};
}
console.log(JSON.stringify(evaluate(old,model,parseCSV(fs.readFileSync(path.join(__dirname,"../data/v3/research_readiness.csv"),"utf8"))),null,2));
