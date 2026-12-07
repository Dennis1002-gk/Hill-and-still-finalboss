"use strict";
const fs=require("node:fs"),path=require("node:path");
const {parseCSV}=require("./mer-shadow-bridge.js");
function buildQueue(r,l,s,p,v){
 const unique=(rows,key)=>{const map=new Map();for(const x of rows){if(!x[key]||map.has(x[key]))throw Error("bad id "+x[key]);map.set(x[key],x)}return map};
 const read=unique(r,"HS_ID"),legacy=unique(l,"HS_ID"),staged=unique(s,"ID");
 if(legacy.size+staged.size!==read.size||[...legacy.keys()].some(k=>staged.has(k)||!read.has(k))||[...staged.keys()].some(k=>!read.has(k)))throw Error("join mismatch");
 const group=(rows,key)=>{let map=new Map();for(const row of rows){if(!map.has(row[key]))map.set(row[key],[]);map.get(row[key]).push(row)}return map};
 const pm=group(p.filter(x=>x.spotify_id&&["UNIQUE_ALBUM_MATCH","UNIQUE_TITLE_CREDIT_ONLY"].includes(x.status)),"spotify_id"),vid=group(v,"HS_ID");
 if([...vid.keys()].some(x=>!read.has(x)))throw Error("orphan video");
 const out=r.map(x=>{
  const id=x.HS_ID,spotify=legacy.get(id)?.Stored_source_id||staged.get(id)?.Spotify_Track_ID||"",c=pm.get(spotify)||[],vs=vid.get(id)||[];
  const hist=vs.filter(t=>t.track_status==="HISTORICAL_MATCH"&&t.youtube_id);
  const pmLevel=c.length===1?c[0].status:c.length?"MULTIPLE_PMEMO_CANDIDATES":"NONE";
  const sourceClaim=!!spotify&&x.source_feature_conflict==="NO"&&["ID_NAME_MATCH","STAGED_SOURCE_ID_CLAIM"].includes(x.source_match_status);
  const histExact=hist.some(t=>t.match_basis==="STORED_SPOTIFY_ID"&&t.spotify_id===spotify&&spotify);
  // Evidence collection order, not musical quality, rights status, or release eligibility.
  let tier=sourceClaim&&pmLevel==="UNIQUE_ALBUM_MATCH"?"P1_PMEMO_ALBUM":sourceClaim&&c.length?"P2_PMEMO_OTHER":sourceClaim&&histExact?"P3_SOURCE_AND_VIDEO":sourceClaim?"P4_SOURCE_CLAIM":x.source_feature_conflict==="YES"||x.next_recording_action==="DISAMBIGUATE_RECORDING"?"P6_CONFLICT":x.next_recording_action==="SEARCH_NEW_SOURCE"?"P7_SOURCE_SEARCH":"P5_CANDIDATE_REVIEW";
  return {HS_ID:id,title:x.title,artist:x.artist,genre:x.genre,catalog:x.catalog,priority:tier,spotify_id:spotify,source_match_status:x.source_match_status,feature_conflict:x.source_feature_conflict,stored_valence_present:x.stored_valence_present,pmemo_candidate_count:c.length,pmemo_candidate_ids:c.map(t=>t.pmemo_id).join(";"),pmemo_match:pmLevel,pmemo_reference_excerpt:c.map(t=>`${t.pmemo_id}:${t.chorus_start}-${t.chorus_end}`).join(";"),historical_video_ids:[...new Set(hist.map(t=>t.youtube_id))].join(";"),historical_exact_id_video:histExact?"YES":"NO",playback_historical_status:x.playback_historical_status,recording_verified:"NO",audio_identity_verified:"NO",valence_arousal_validated:"NO",rights_status:x.rights_status,suitability_status:x.content_suitability,strict_aep_ready:x.strict_aep_ready,verification_action:x.next_recording_action,blockers:x.blockers};
 });
 return out.sort((a,b)=>a.priority.localeCompare(b.priority)||a.HS_ID.localeCompare(b.HS_ID));
}
const files=["data/v3/research_readiness.csv","data/v3/source_match_manifest.csv","research/HILL_AND_STILL_genre_balance_additions.csv","data/v3/mer_pmemo_spotify_candidates.csv","data/v3/catalog_playback_candidates.csv"];
const q=buildQueue(...files.map(p=>parseCSV(fs.readFileSync(path.resolve(__dirname,"..",p),"utf8"))));
const csv=rows=>{const h=Object.keys(rows[0]);const esc=x=>'"'+String(x??"").replace(/"/g,'""')+'"';return [h.map(esc).join(","),...rows.map(x=>h.map(k=>esc(x[k])).join(","))].join("\n")+"\n"};
if(process.argv[2])fs.writeFileSync(process.argv[2],csv(q));else console.log(JSON.stringify({rows:q.length,strict_ready:q.filter(x=>x.strict_aep_ready==="YES").length}));
