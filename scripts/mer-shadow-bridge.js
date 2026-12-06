"use strict";
// Offline shadow adapter; never changes ranking or research conditions.
function parseCSV(s){s=s.replace(/^\uFEFF/,"");let rows=[],r=[],v="",q=false;for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c==='"'){if(s[i+1]==='"'){v+='"';i++}else q=false}else v+=c}else if(c==='"')q=true;else if(c===','){r.push(v);v=""}else if(c==='\n'){r.push(v.replace(/\r$/,""));rows.push(r);r=[];v=""}else v+=c}if(v||r.length){r.push(v);rows.push(r)}if(q)throw Error("unclosed quote");const h=rows.shift();return rows.map(r=>{if(r.length!==h.length)throw Error("bad row");return Object.fromEntries(h.map((k,j)=>[k,r[j]]))})}
function createShadowCatalog(readiness,legacy,staged,candidates,estimates=[]){
  const byId=new Map();
  for(const r of readiness){if(!r.HS_ID||byId.has(r.HS_ID))throw Error("Invalid readiness ID");byId.set(r.HS_ID,r)}
  const sources=new Map();
  for(const r of [...legacy.map(x=>({id:x.HS_ID,spotify:x.Stored_source_id})),...staged.map(x=>({id:x.ID,spotify:x.Spotify_Track_ID}))]){if(!byId.has(r.id)||sources.has(r.id))throw Error("Invalid catalog join");sources.set(r.id,r.spotify)}
  if(sources.size!==byId.size)throw Error("Missing source entries");
  const candidateMap=new Map();
  for(const r of candidates){if(r.spotify_id&&["UNIQUE_ALBUM_MATCH","UNIQUE_TITLE_CREDIT_ONLY"].includes(r.status)){const list=candidateMap.get(r.spotify_id)||[];list.push({pmemo_id:r.pmemo_id,match_status:r.status,recording_verified:r.recording_verified});candidateMap.set(r.spotify_id,list)}}
  const estimateMap=new Map();
  for(const e of estimates){if(!byId.has(e.HS_ID)||estimateMap.has(e.HS_ID))throw Error("Invalid estimate ID");estimateMap.set(e.HS_ID,e)}
  const validInterval=x=>x&&[x.lower,x.estimate,x.upper].every(n=>typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=1)&&x.lower<=x.estimate&&x.estimate<=x.upper;
  return readiness.map(r=>{
    const id=r.HS_ID,spotify=sources.get(id),c=candidateMap.get(spotify)||[],e=estimateMap.get(id);
    const linked=!!(e&&e.spotify_id===spotify&&spotify&&e.recording_identity_reviewed===true&&e.segment_scope==="excerpt"&&/^[a-f0-9]{64}$/i.test(e.audio_sha256||"")&&e.provenance_reference&&e.prediction?.schema==="hs_mer_v7_groupcal_139_v1"&&e.prediction?.out_of_distribution_flag===false&&validInterval(e.prediction?.emotion?.valence)&&validInterval(e.prediction?.emotion?.arousal));
    return {HS_ID:id,title:r.title,artist:r.artist,stored_spotify_id:spotify||null,pmemo_candidates:c,readiness:r.strict_aep_ready,shadow_prediction:linked?{emotion:e.prediction.emotion,audio_sha256:e.audio_sha256,scope:"excerpt",provenance_reference:e.provenance_reference}:null,automatic_ranking_allowed:false,status:linked?"RESEARCH_SHADOW_ONLY":c.length?"SOURCE_CANDIDATE_PENDING_RECORDING":"AWAIT_VERIFIED_AUDIO"};
  });
}
function shadowRecommend(recommender,library,user,condition,shadow){
  if(!recommender||typeof recommender.recommendByCondition!=="function")throw Error("Recommender unavailable");
  const byId=new Map(shadow.map(r=>[r.HS_ID,r]));
  const baseline=recommender.recommendByCondition(library,user,condition);
  return baseline.map(row=>({baseline:row,shadow:byId.get(row.sound.id)||null,automatic_ranking_allowed:false}));
}
module.exports={parseCSV,createShadowCatalog,shadowRecommend};
if(require.main===module){const fs=require("node:fs"),path=require("node:path");const root=path.resolve(__dirname,"..");const files=["data/v3/research_readiness.csv","data/v3/source_match_manifest.csv","research/HILL_AND_STILL_genre_balance_additions.csv","data/v3/mer_pmemo_spotify_candidates.csv"];const rows=createShadowCatalog(...files.map(f=>parseCSV(fs.readFileSync(path.join(root,f),"utf8"))));console.log(JSON.stringify({catalog:rows.length,candidate_tracks:rows.filter(x=>x.pmemo_candidates.length).length,strict_ready:rows.filter(x=>x.readiness==="YES").length,automatic_ranking_allowed:rows.filter(x=>x.automatic_ranking_allowed).length},null,2));if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(rows,null,2));}
