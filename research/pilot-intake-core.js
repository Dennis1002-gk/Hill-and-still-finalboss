/* Explicit consent once, immutable submission, no silent analytics. */
function makeIntake(){
 "use strict";
 const protocol="hs-pilot-2.3",notice="hs-consent-2026-12-07-v1";
 const validScale=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
 function validateShared(p){return !!p&&p.protocol===protocol&&p.notice===notice&&p.consent===true&&["A","B","C","D"].includes(p.arm)&&validScale(p.preStress,0,10)&&validScale(p.postStress,0,10)&&validScale(p.preEnergy,1,5)&&validScale(p.postEnergy,1,5)&&validScale(p.goalAchievement,1,5)&&validScale(p.satisfaction,1,5)&&validScale(p.elapsedSeconds,0,3600)&&["completed","interrupted","not_listened"].includes(p.exposure)&&validScale(p.interruptions,0,100)&&p.algorithm==="2.3.0"&&p.catalog==="fb41016-1040";}
 function validateResearch(p){
  const str=(v,max)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
  if(!validateShared(p)||!str(p.preMood,80)||!str(p.goal,80)||!str(p.preferredGenre,80)||!Array.isArray(p.recommendations))return false;
  if(p.arm==="D"?p.recommendations.length!==0:p.recommendations.length>5)return false;
  const ids=new Set();
  return p.recommendations.every((t,i)=>{
   if(!t||!str(t.track_id,128)||ids.has(t.track_id)||!str(t.track_title,300)||!str(t.artist,300)||t.recommendation_rank!==i+1||!(t.recommendation_score===null||Number.isFinite(t.recommendation_score))||!validScale(t.listened_seconds,0,p.elapsedSeconds)||!["not_listened","completed","interrupted","failed"].includes(t.playback_status))return false;
   if(t.favorite!=null&&typeof t.favorite!=="boolean")return false;
   for(const field of ["taste_feedback","goal_feedback"])if(t[field]!=null&&!["fits","does_not_fit"].includes(t[field]))return false;
   ids.add(t.track_id);return true;
  });
 }
 function validate(p){return validateShared(p)&&typeof p.token==="string"&&/^[a-f0-9]{64}$/.test(p.token);}
 function createSender(transport, validatePayload=validate){let state="idle",pending=null,receipt=null,lockedPayload=null;
  return {get state(){return state;},get receipt(){return receipt;},async finish(p){
   if(!validatePayload(p))throw Error("Invalid session or consent");
   const encoded=JSON.stringify(p);
   if(lockedPayload!==null&&lockedPayload!==encoded)throw Error("Session changed after submission attempt");
   if(state==="saved")return receipt;if(pending)return pending;
   lockedPayload=encoded;state="sending";
   pending=(async()=>{try{const result=await transport(p);if(!result||result.saved!==true||typeof result.receipt!=="string")throw Error("No server receipt");receipt=result.receipt;state="saved";return receipt;}catch(e){state="retry";throw e;}finally{pending=null;}})();
   return pending;
  }};
 }
 return {protocol,notice,validate,validateShared,validateResearch,createSender};
}
const HSIntake=makeIntake();
if(typeof module!=="undefined"&&module.exports)module.exports=HSIntake;else if(typeof window!=="undefined")window.HSIntake=HSIntake;
