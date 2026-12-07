"use strict";
function extract(doc,mbid){
 const ids=doc?.metadata?.tags?.musicbrainz_recordingid;
 if(!Array.isArray(ids)||!ids.some(x=>String(x).toLowerCase()===mbid.toLowerCase()))throw Error("recording ID absent or mismatch");
 const get=(p)=>p.split(".").reduce((v,k)=>v?.[k],doc);
 const keys=["rhythm.bpm","rhythm.danceability","rhythm.onset_rate","lowlevel.average_loudness","lowlevel.dynamic_complexity","lowlevel.spectral_centroid.mean","lowlevel.spectral_flux.mean","lowlevel.spectral_rms.mean","lowlevel.dissonance.mean","tonal.key_strength","tonal.chords_changes_rate","metadata.audio_properties.length"];
 const values=Object.fromEntries(keys.map(k=>[k,typeof get(k)==="number"&&Number.isFinite(get(k))?get(k):null]));
 const missing=keys.filter(k=>values[k]===null);
 if(values["rhythm.bpm"]!==null&&values["rhythm.bpm"]<=0)throw Error("invalid BPM");
 if(values["metadata.audio_properties.length"]!==null&&values["metadata.audio_properties.length"]<=0)throw Error("invalid duration");
 return {mbid,extractor:get("metadata.version.extractor")||null,essentia:get("metadata.version.essentia")||null,title:get("metadata.tags.title")||null,artist:get("metadata.tags.artist")||null,features:values,missing,complete:missing.length===0,recording_match_to_hs:"PENDING",valence:null,arousal:null,strict_ready:false};
}
const candidates=[
 {hs_id:"S027",mbid:"8161a810-91d2-45fd-86d4-577c9c405705"},
 {hs_id:"S197",mbid:"0cdc9b5b-b16b-4ff1-9f16-5b4ba76f1c17"},
 {hs_id:"S198",mbid:"ec04e3c5-0548-4e73-bfc3-19a26108f302"},
 {hs_id:"S199",mbid:"40bd0203-bc3f-4b15-9ab3-ceeb2ef35d7a"}
];
async function main(){
 const fs=require("node:fs");const out=[];
 for(const r of candidates){
  try{
   const response=await fetch("https://acousticbrainz.org/api/v1/"+r.mbid+"/low-level",{signal:AbortSignal.timeout(20000),redirect:"error"});
   if(!response.ok){out.push({...r,status:"HTTP_"+response.status});if(response.status===429)break;continue;}
   const doc=await response.json();out.push({...r,status:"RETRIEVED_CANDIDATE",...extract(doc,r.mbid)});
  }catch(e){out.push({...r,status:"REQUEST_OR_VALIDATION_ERROR",error:String(e.message)});}
  await new Promise(r=>setTimeout(r,1100));
 }
 fs.writeFileSync("acousticbrainz_pilot_output.json",JSON.stringify(out,null,2),{flag:"wx"});
 console.log("Saved "+out.length+" candidate results; not approved for ranking.");
}
module.exports={extract};if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
