"use strict";
const fs=require("node:fs"),path=require("node:path");
const m=require("../ai/aep-session-v03.js"),{parseCSV}=require("../scripts/mer-shadow-bridge.js");
function tests(m,readiness){
 let n=0;const check=(c,msg)=>{if(!c)throw Error(msg);n++};
 const iv=x=>({lower:x-.04,estimate:x,upper:x+.04});
 const tr=(id,v,a,opts={})=>({id,recording_id:id,artist:id,emotion:{valence:iv(v),arousal:iv(a)},ood:false,preference:.5,...opts});
 const pool=Array.from({length:12},(_,i)=>tr("t"+i,.15+.06*i,.18+.05*i));
 const input={mode:"fixture",current:[.15,.18],target:[.81,.73],tracks:pool,steps:5};
 const s=m.start(input),v=s.view();
 check(v.path.length===5,"initial route");
 check(!v.automatic_playback_allowed&&!v.dynamic_ranking_enabled&&!v.clinical_claim,"shadow only");
 const t=v.path[0];
 const next=s.feedback({track_id:t.id,action:"played",preference:"like",stop:false,comfortable:true,current:[.4,.35]});
 check(next.remaining_steps===4,"decrement played");
 check(next.path.every(x=>x.recording_id!==t.recording_id),"history no repeat");
 check(next.path[0].waypoint[0]===.4,"explicit current");
 const q=next.path[0];
 const skip=s.feedback({track_id:q.id,action:"skip",preference:"none",stop:false,comfortable:true});
 check(skip.remaining_steps===4,"skip no decrement");
 check(skip.path.every(x=>x.recording_id!==q.recording_id),"skip excludes");
 check(skip.path[0].waypoint[0]===.4,"missing self-report no inference");
 let caught=false;try{s.feedback({track_id:"wrong",action:"played",preference:"none",stop:false,comfortable:true})}catch{caught=true}check(caught,"wrong id rejected");
 check(s.view().feedback_count===2,"invalid feedback not recorded");
 const changed=s.feedback({track_id:skip.path[0].id,action:"played",preference:"none",stop:false,comfortable:true,target:[.25,.25]});
 check(Math.abs(changed.path.at(-1).waypoint[0]-.25)<1e-10,"target changed");
 check(s.feedback({stop:true}).status==="STOPPED","stop no extra fields");
 check(s.view().path.length===0&&s.view().feedback_count===0,"stop clears");
 const u=m.start(input);check(u.feedback({stop:false,comfortable:false}).status==="STOPPED","discomfort");
 const z=m.start({...input,steps:1});check(z.feedback({track_id:z.view().path[0].id,action:"played",preference:"none",stop:false,comfortable:true}).status==="SESSION_COMPLETE","session complete");
 const c=m.start(input);check(c.reset().status==="CLEARED"&&c.view().path.length===0,"clear");
 const e=m.start({...input,tracks:[]});check(e.view().status==="NO_ELIGIBLE_TRACKS","empty");
 const same=[tr("a",.15,.18,{artist:"shared"}),tr("b",.45,.45,{artist:"shared"}),tr("c",.45,.45),tr("d",.81,.73)];
 const p=m.start({...input,steps:3,tracks:same});check(p.view().path[0].id==="a","preference fixture start");
 const after=p.feedback({track_id:"a",action:"played",preference:"like",stop:false,comfortable:true,current:[.45,.45]});
 check(after.path[0].id==="b"&&Math.abs(after.path[0].components.preference-1/3)<1e-9,"explicit like bounded update");
 const d=m.start({...input,steps:3,tracks:same});const dd=d.feedback({track_id:"a",action:"played",preference:"dislike",stop:false,comfortable:true,current:[.45,.45]});check(dd.path[0].id==="c","dislike changes preference");
 const j=m.start(input);caught=false;try{j.feedback({track_id:j.view().path[0].id,action:"skip",preference:"like",stop:false,comfortable:true})}catch{caught=true}check(caught,"skip cannot imply like");
 const real=readiness.map(r=>tr(r.HS_ID,.5,.5,{recording_reviewed:true,playback_verified:true,rights_verified:true,suitability_verified:true,independent_validation_approved:true,audio_sha256:"a".repeat(64),provenance_reference:"fixture"}));
 check(m.start({...input,mode:"catalog",tracks:real,readiness}).view().status==="NO_ELIGIBLE_TRACKS","actual catalog fail closed");
 let seed=8421,completed=0,stopped=0,empty=0,played=0,skips=0;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<100;i++){
  const trk=Array.from({length:18},(_,j)=>tr("r"+j,.05+.9*rand(),.05+.9*rand(),{artist:"a"+(j%12)}));
  const sess=m.start({...input,tracks:trk,current:[rand(),rand()],target:[rand(),rand()],beamWidth:8});
  const seen=new Set();
  while(sess.view().status==="ACTIVE"){
   const snap=sess.view(),t=snap.path[0];
   if(seen.has(t.recording_id))throw Error("repeat in simulated session");
   seen.add(t.recording_id);
   const roll=rand();
   if(roll<.035){sess.feedback({stop:true});break}
   const action=roll<.20?"skip":"played";
   if(action==="skip")skips++;else played++;
   sess.feedback({track_id:t.id,action,preference:action==="skip"?"none":rand()<.5?"like":"none",stop:false,comfortable:true,current:[rand(),rand()]});
  }
  const status=sess.view().status;
  if(status==="SESSION_COMPLETE")completed++;else if(status==="STOPPED")stopped++;else if(status==="NO_ELIGIBLE_TRACKS")empty++;else throw Error(status);
 }
 return {checks:n,synthetic_sessions:100,completed,stopped,empty,played_events:played,skip_events:skips,repeat_recordings:0,catalog_rows:readiness.length,catalog_eligible:0};
}
console.log(JSON.stringify(tests(m,parseCSV(fs.readFileSync(path.join(__dirname,"../data/v3/research_readiness.csv"),"utf8"))),null,2));
