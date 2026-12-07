/* Isolated QA; never writes participant data. */
function makePilot(){
"use strict";
const VERSION="pilot-2.1-draft",DURATION=120,ARMS=["A","B","C","D"];
function allocation(blocks,random){
  if(!Number.isInteger(blocks)||blocks<1||blocks>100||typeof random!=="function")throw new Error("Invalid allocation parameters");
  const out=[];for(let b=0;b<blocks;b++){const a=[...ARMS];for(let i=a.length-1;i>0;i--){const r=random();if(typeof r!=="number"||!Number.isFinite(r)||r<0||r>=1)throw new Error("Invalid random value");const j=Math.floor(r*(i+1));[a[i],a[j]]=[a[j],a[i]];}for(const arm of a)out.push({slot:out.length+1,arm});}return out;
}
function validCheckin(x){return !!x&&Number.isInteger(x.stress)&&x.stress>=0&&x.stress<=10&&Number.isInteger(x.energy)&&x.energy>=1&&x.energy<=5;}
function validate(x){
 const errors=[];
 if(!x||typeof x!=="object")return ["Missing session"];
 if(x.mode!=="QA_ONLY")errors.push("Only synthetic QA is enabled");
 if(!ARMS.includes(x.arm))errors.push("Invalid group");
 if(!validCheckin(x.pre)||!validCheckin(x.post))errors.push("Invalid before/after values");
 if(x.qaConfirmed!==true)errors.push("Synthetic QA confirmation missing");
 if(!Number.isFinite(x.elapsedSeconds)||x.elapsedSeconds<DURATION)errors.push("Timer not completed");
 if(!["simulated_complete","simulated_interrupted"].includes(x.exposure))errors.push("Missing simulated exposure status");
 if(!Number.isInteger(x.interruptions)||x.interruptions<0)errors.push("Invalid interruption count");
 if(!Array.isArray(x.trackIds)||(x.arm==="D"&&x.trackIds.length!==0)||(x.arm!=="D"&&(x.trackIds.length!==5||new Set(x.trackIds).size!==5||x.trackIds.some(t=>typeof t!=="string"||!t))))errors.push("Incorrect group recommendation set");
 return errors;
}
function receipt(x){
 const errors=validate(x);if(errors.length)throw new Error(errors.join("; "));
 return {protocol:VERSION,data_origin:"synthetic_qa",eligible_for_research:false,condition:x.arm,algorithm_version:"2.0.0",planned_duration_seconds:DURATION,timer_elapsed_seconds:x.elapsedSeconds,exposure:x.exposure,interruptions:x.interruptions,pre:{stress:x.pre.stress,energy:x.pre.energy},post:{stress:x.post.stress,energy:x.post.energy},track_ids:[...x.trackIds],database_write:false};
}
return Object.freeze({VERSION,DURATION,allocation,validate,receipt});
}
const HSPilot=makePilot();
if(typeof module!=="undefined"&&module.exports)module.exports=HSPilot;
else if(typeof window!=="undefined")window.HSPilot=HSPilot;
