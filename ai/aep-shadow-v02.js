"use strict";
function createPlanner(){
 const VERSION="hs-aep-shadow-0.2";
 const valid=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=1;
 const pair=x=>Array.isArray(x)&&x.length===2&&x.every(valid);
 const interval=x=>x&&[x.lower,x.estimate,x.upper].every(valid)&&x.lower<=x.estimate&&x.estimate<=x.upper;
 const norm=x=>String(x??"").normalize("NFKC").trim().toLowerCase();
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])/Math.SQRT2;
 const mid=x=>[x.valence.estimate,x.arousal.estimate];
 const width=x=>((x.valence.upper-x.valence.lower)+(x.arousal.upper-x.arousal.lower))/2;
 const weights=Object.freeze({target:0.55,transition:0.25,uncertainty:0.15,preference:0.05});
 function plan(input){
  const {current,target,tracks,readiness,history=[],excluded=[],steps=5,beamWidth=24,mode="catalog",stopped=false,trialWeights=weights}=input;
  const names=Object.keys(weights);
  if(!trialWeights||Object.keys(trialWeights).length!==names.length||!names.every(k=>valid(trialWeights[k]))||Math.abs(names.reduce((s,k)=>s+trialWeights[k],0)-1)>1e-9)throw Error("invalid weights");
  if(mode==="catalog"&&names.some(k=>trialWeights[k]!==weights[k]))throw Error("catalog trial weights forbidden");
  if(!["catalog","fixture"].includes(mode)||!pair(current)||!pair(target)||!Array.isArray(tracks)||!Array.isArray(history)||!Array.isArray(excluded)||!Number.isInteger(steps)||steps<1||steps>8||!Number.isInteger(beamWidth)||beamWidth<1||beamWidth>64)throw Error("invalid request");
  const result=(status,path=[],cost=0,eligible=0)=>({version:VERSION,status,mode,automatic_playback_allowed:false,clinical_claim:false,eligible,requested_steps:steps,path,cost});
  if(stopped)return result("STOPPED");
  if(mode==="catalog"&&!Array.isArray(readiness))throw Error("missing readiness manifest");
  const ready=new Map((readiness||[]).map(r=>[r.HS_ID,r]));
  if(mode==="catalog"&&ready.size!==readiness.length)throw Error("duplicate readiness id");
  const blocked=new Set([...history,...excluded].map(norm));
  // Propagate exclusions/history from any known track ID to all versions of its recording.
  for(const t of tracks)if(blocked.has(norm(t.id))&&norm(t.recording_id))blocked.add(norm(t.recording_id));
  const ids=new Set(),eligible=[];
  for(const t of tracks){
   const id=norm(t.id),record=norm(t.recording_id),artist=norm(t.artist),e=t.emotion;
   if(!id||ids.has(id))throw Error("duplicate or missing track id");ids.add(id);
   if(!record||!artist||blocked.has(id)||blocked.has(record)||!interval(e?.valence)||!interval(e?.arousal)||t.ood!==false)continue;
   if(mode==="catalog"){
    const r=ready.get(t.id);
    // No candidate can enter without both the separate readiness manifest and reviewed evidence.
    if(r?.strict_aep_ready!=="YES"||t.recording_reviewed!==true||t.playback_verified!==true||t.rights_verified!==true||t.suitability_verified!==true||t.independent_validation_approved!==true||!(/^[a-f0-9]{64}$/i.test(t.audio_sha256||""))||!t.provenance_reference)continue;
   }
   eligible.push({id,record,artist,title:String(t.title||t.id),emotion:e,p:mid(e),width:width(e),preference:valid(t.preference)?t.preference:0.5});
  }
  eligible.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  if(!eligible.length)return result("NO_ELIGIBLE_TRACKS");
  let beam=[{path:[],records:new Set(),artists:new Set(),prev:current,cost:0,key:""}];
  for(let i=0;i<steps;i++){
   const alpha=steps===1?1:i/(steps-1),waypoint=current.map((v,j)=>v+alpha*(target[j]-v));
   let next=[];
   for(const s of beam)for(const t of eligible){
    if(s.records.has(t.record)||s.artists.has(t.artist))continue;
    const components={target:dist(t.p,waypoint),transition:dist(t.p,s.prev),uncertainty:t.width,preference:1-t.preference};
    const cost=names.reduce((a,k)=>a+trialWeights[k]*components[k],0);
    next.push({path:[...s.path,{id:t.id,title:t.title,recording_id:t.record,artist:t.artist,waypoint,emotion:t.emotion,components,cost}],records:new Set([...s.records,t.record]),artists:new Set([...s.artists,t.artist]),prev:t.p,cost:s.cost+cost,key:s.key+"|"+t.id});
   }
   if(!next.length)break;
   next.sort((a,b)=>a.cost-b.cost||(a.key<b.key?-1:a.key>b.key?1:0));
   beam=next.slice(0,beamWidth);
  }
  const best=beam[0];
  return result(best.path.length===steps?"PREVIEW_COMPLETE":"PREVIEW_PARTIAL",best.path,best.cost,eligible.length);
 }
 function replan(input,feedback){
  if(!feedback||typeof feedback.stop!=="boolean"||typeof feedback.comfortable!=="boolean"||!Array.isArray(feedback.played_ids))throw Error("missing explicit feedback");
  if(feedback.stop||!feedback.comfortable)return {version:VERSION,status:"STOPPED",mode:input.mode||"catalog",path:[],automatic_playback_allowed:false,clinical_claim:false};
  if(!pair(feedback.current))throw Error("missing self-reported current state");
  if(feedback.remaining_steps!==undefined&&(!Number.isInteger(feedback.remaining_steps)||feedback.remaining_steps<0||feedback.remaining_steps>8))throw Error("invalid remaining steps");
  if(feedback.remaining_steps===0)return {version:VERSION,status:"SESSION_COMPLETE",mode:input.mode||"catalog",path:[],automatic_playback_allowed:false,clinical_claim:false};
  return plan({...input,current:feedback.current,steps:feedback.remaining_steps??input.steps,history:[...(input.history||[]),...feedback.played_ids]});
 }
 return {VERSION,weights,plan,replan};
}
module.exports=createPlanner();
