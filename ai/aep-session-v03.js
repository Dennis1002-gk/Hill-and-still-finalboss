"use strict";
const base=require("./aep-shadow-v02.js");
function createSessionPlanner(base){
 const VERSION="hs-aep-shadow-0.3";
 const norm=x=>String(x??"").normalize("NFKC").trim().toLowerCase();
 const valid=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=1;
 const pair=x=>Array.isArray(x)&&x.length===2&&x.every(valid);
 const key=t=>norm(t.recording_id);
 // Session-only explicit preference evidence; no learned clinical or emotion-response effect.
 function start(input){
   const {current,target,tracks,steps=5,mode="catalog"}=input;
   if(!pair(current)||!pair(target)||!Array.isArray(tracks)||!Number.isInteger(steps)||steps<1||steps>8)throw Error("invalid session");
   const config={...input,tracks:JSON.parse(JSON.stringify(tracks)),current:[...current],target:[...target],history:[...(input.history||[])],excluded:[...(input.excluded||[])],readiness:input.readiness?JSON.parse(JSON.stringify(input.readiness)):undefined,steps,mode};
   let remaining=steps,status="ACTIVE",state=[...current],goal=[...target],history=[...config.history],excluded=[...config.excluded],preferences=new Map(),pending=null,events=0;
   function view(){
     return {version:VERSION,status,remaining_steps:remaining,feedback_count:events,automatic_playback_allowed:false,clinical_claim:false,persistence:"none",dynamic_ranking_enabled:false,path:pending?JSON.parse(JSON.stringify(pending.path)):[]};
   }
   function recompute(){
     if(status!=="ACTIVE")return view();
     const t=config.tracks.map(t=>{
       const p=preferences.get(norm(t.artist));
       const prior=valid(t.preference)?t.preference:.5;
       // two pseudo-observations regularize explicit artist-level preference. Not fitted to listener outcomes.
       return {...t,preference:p?(2*prior+p.likes)/(2+p.likes+p.dislikes):prior};
     });
     pending=base.plan({...config,tracks:t,current:state,target:goal,steps:remaining,history,excluded});
     if(!pending.path.length){status="NO_ELIGIBLE_TRACKS";pending=null;}
     return view();
   }
   function stop(){
     status="STOPPED";pending=null;preferences.clear();history=[];excluded=[];state=null;goal=null;events=0;
     return view();
   }
   function feedback(e){
     if(status!=="ACTIVE")throw Error("session is not active");
     if(!e||typeof e.stop!=="boolean")throw Error("explicit stop flag required");
     if(e.stop)return stop();
     if(typeof e.comfortable!=="boolean")throw Error("explicit comfort response required");
     if(!e.comfortable)return stop();
     if(!pending?.path.length||norm(e.track_id)!==pending.path[0].id)throw Error("feedback must refer to next proposed track");
     if(!["played","skip"].includes(e.action)||!["like","dislike","none"].includes(e.preference))throw Error("invalid feedback action");
     if(e.action==="skip"&&e.preference!=="none")throw Error("skip is not preference evidence");
     if(e.current!==undefined&&e.current!==null&&!pair(e.current))throw Error("invalid self report");
     if(e.target!==undefined&&!pair(e.target))throw Error("invalid target");
     const t=pending.path[0];
     if(e.action==="played"){
       remaining--;
       history.push(t.recording_id,t.id);
       if(e.preference!=="none"){
         const p=preferences.get(t.artist)||{likes:0,dislikes:0};
         p[e.preference==="like"?"likes":"dislikes"]++;
         preferences.set(t.artist,p);
         if(e.preference==="dislike")excluded.push(t.recording_id);
       }
     }else excluded.push(t.recording_id);
     if(pair(e.current))state=[...e.current]; // missing feedback never inferred from music
     if(pair(e.target))goal=[...e.target];
     events++;
     pending=null;
     if(remaining===0){status="SESSION_COMPLETE";preferences.clear();history=[];excluded=[];state=null;goal=null;return view();}
     return recompute();
   }
   function reset(){
     status="CLEARED";pending=null;preferences.clear();history=[];excluded=[];state=null;goal=null;events=0;
     return view();
   }
   recompute();
   return Object.freeze({view,feedback,stop,reset});
 }
 return {VERSION,start};
}
module.exports=createSessionPlanner(base);
