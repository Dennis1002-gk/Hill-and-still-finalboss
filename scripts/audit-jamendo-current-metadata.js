"use strict";
// Read-only metadata audit. No audio download, no credentials in output, no retry on quota/auth errors.
// Node >=18. Run from repo root after checking the Jamendo API terms.
const fs=require("node:fs");
const {parseCSV}=require("./mer-shadow-bridge.js");
function summarize(row,track){
 if(!track)return {jamendo_id:row.jamendo_id,status:"NOT_RETURNED",download_allowed:null,current_license:null,archival_license:row.archival_license,metadata_match:false,analysis_permission:"PENDING"};
 const norm=x=>String(x??"").normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();
 const lic=x=>String(x??"").replace(/^http:/,"https:").replace(/\/$/,"").toLowerCase();
 const idMatch=String(track.id)===row.jamendo_id;
 const match=idMatch&&norm(track.name)===norm(row.title)&&norm(track.artist_name)===norm(row.artist)&&Number.isFinite(Number(track.duration))&&Math.abs(Number(track.duration)-Number(row.duration_seconds))<=2;
 const allowed=typeof track.audiodownload_allowed==="boolean"?track.audiodownload_allowed:null;
 const license=typeof track.license_ccurl==="string"?track.license_ccurl:null;
 return {jamendo_id:row.jamendo_id,status:"RETURNED",download_allowed:allowed,current_license:license,archival_license:row.archival_license,license_match:!!license&&lic(license)===lic(row.archival_license),metadata_match:match,analysis_permission:"PENDING",audio_downloaded:false};
}
async function main(){
 const key=process.env.JAMENDO_CLIENT_ID;if(!key)throw Error("Set JAMENDO_CLIENT_ID locally; never paste credentials into chat or commit them.");
 const rows=parseCSV(fs.readFileSync("research/jamendo_pilot_100_acquisition_manifest.csv","utf8"));
 if(rows.length!==100||new Set(rows.map(x=>x.jamendo_id)).size!==100)throw Error("Invalid manifest");
 const out=[];
 for(let i=0;i<rows.length;i+=20){
  const batch=rows.slice(i,i+20);
  const url=new URL("https://api.jamendo.com/v3.0/tracks/");
  url.search=new URLSearchParams({client_id:key,format:"json",id:batch.map(r=>r.jamendo_id).join(" "),limit:"20",type:"single albumtrack"}).toString();
  let res;try{res=await fetch(url,{signal:AbortSignal.timeout(30000),redirect:"error"})}catch{throw Error("Network request failed; no credentials logged");}
  if(!res.ok)throw Error("HTTP "+res.status+"; stopped without retry");
  const data=await res.json();if(data.headers?.status!=="success"||!Array.isArray(data.results))throw Error("API response not successful; stopped");
  const map=new Map();for(const t of data.results){const id=String(t.id);if(!batch.some(x=>x.jamendo_id===id)||map.has(id))throw Error("Unexpected returned ID");map.set(id,t)}
  for(const row of batch)out.push(summarize(row,map.get(row.jamendo_id)));
 }
 const path="jamendo_current_metadata_audit.json";
 fs.writeFileSync(path,JSON.stringify({checked_at:new Date().toISOString(),rows:out},null,2),{flag:"wx"});
 console.log("Saved "+out.length+" metadata records. No audio downloaded.");
}
module.exports={summarize};
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
