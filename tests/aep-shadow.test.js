"use strict";
const fs=require("node:fs"),path=require("node:path");
const aep=require("../ai/aep-shadow.js");
const {parseCSV}=require("../scripts/mer-shadow-bridge.js");
function runTests(aep,readiness){
 const assert=(x,msg)=>{if(!x)throw Error(msg)};
 const iv=(x,w=.12)=>({lower:Math.max(0,x-w/2),estimate:x,upper:Math.min(1,x+w/2)});
 const track=(id,v,a,opts={})=>({id,recording_id:id,artist:id,title:id,emotion:{valence:iv(v),arousal:iv(a)},ood:false,preference:.5,...opts});
 const fixture=Array.from({length:10},(_,i)=>track("t"+i,.15+.07*i,.18+.065*i));
 const inp={mode:"fixture",current:[.15,.18],target:[.78,.765],tracks:fixture,steps:5};
 let tests=0;const check=(cond,msg)=>{assert(cond,msg);tests++};
 const p=aep.plan(inp);
 check(p.path.length===5,"full route");
 check(new Set(p.path.map(x=>x.recording_id)).size===5,"no repeated recording");
 check(new Set(p.path.map(x=>x.artist)).size===5,"no repeated artist");
 check(p.path[0].waypoint[0]===inp.current[0]&&Math.abs(p.path[4].waypoint[0]-inp.target[0])<1e-10,"endpoint waypoint");
 check(JSON.stringify(p)===JSON.stringify(aep.plan({...inp,tracks:fixture.slice().reverse()})),"deterministic");
 const duplicate=track("dup",.2,.2,{recording_id:"t0",artist:"t1"});
 const p2=aep.plan({...inp,tracks:[...fixture,duplicate,track("ood",.4,.4,{ood:true}),track("bad",.4,.4,{emotion:{}})],history:["t0"],excluded:["t2"]});
 check(p2.path.every(x=>!["t0","dup","t2","ood","bad"].includes(x.id)),"history, exclusions and invalid inputs");
 check(aep.plan({...inp,tracks:fixture.slice(0,2)}).status==="PREVIEW_PARTIAL","honest shortage");
 check(aep.plan({...inp,tracks:[]}).status==="NO_ELIGIBLE_TRACKS","empty");
 check(aep.replan(inp,{stop:true,comfortable:true,played_ids:[]}).path.length===0,"stop");
 check(aep.replan(inp,{stop:false,comfortable:false,played_ids:[]}).status==="STOPPED","discomfort");
 const p3=aep.replan(inp,{stop:false,comfortable:true,played_ids:["t0"],current:[.3,.3]});
 check(p3.path.every(x=>x.id!=="t0")&&p3.path[0].waypoint[0]===.3,"replan feedback");
 check(p.automatic_playback_allowed===false&&!p.clinical_claim,"preview only");
 const real=readiness.map(r=>track(r.HS_ID,.5,.5,{recording_reviewed:true,playback_verified:true,rights_verified:true,suitability_verified:true,independent_validation_approved:true,audio_sha256:"a".repeat(64),provenance_reference:"fixture only"}));
 const r=aep.plan({...inp,mode:"catalog",tracks:real,readiness});
 check(r.eligible===0&&r.status==="NO_ELIGIBLE_TRACKS","actual readiness fail closed even with mock evidence");
 // Compare search widths on a deterministic synthetic benchmark; objectives not human outcomes.
 let seed=1701;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 let win=0,tie=0,loss=0,greedyCost=0,beamCost=0;
 for(let n=0;n<60;n++){
  const tr=Array.from({length:18},(_,i)=>track("s"+i,rnd(),rnd(),{preference:rnd()}));
  const args={mode:"fixture",current:[rnd(),rnd()],target:[rnd(),rnd()],tracks:tr,steps:5};
  const g=aep.plan({...args,beamWidth:1}),b=aep.plan({...args,beamWidth:24});
  assert(g.path.length===5&&b.path.length===5,"benchmark full");
  greedyCost+=g.cost;beamCost+=b.cost;
  if(b.cost<g.cost-1e-10)win++;else if(b.cost>g.cost+1e-10)loss++;else tie++;
 }
 return {tests,actual_catalog_rows:readiness.length,actual_catalog_eligible:r.eligible,fixture_route:p.path.map(x=>x.id),benchmark:{scenarios:60,beam_better:win,ties:tie,beam_worse:loss,greedy_mean_cost:greedyCost/60,beam_mean_cost:beamCost/60,relative_reduction:1-beamCost/greedyCost}};
}
const readiness=parseCSV(fs.readFileSync(path.join(__dirname,"../data/v3/research_readiness.csv"),"utf8"));
console.log(JSON.stringify(runTests(aep,readiness),null,2));
