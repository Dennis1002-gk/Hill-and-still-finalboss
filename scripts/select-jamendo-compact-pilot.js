"use strict";
const fs=require("node:fs");
function compactSelect(mood,all,meta,licenses,trackhash,tarhash){
const parse=s=>s.trimEnd().split(/\r?\n/).slice(1).map(x=>x.split("\t"));
const a=new Map(parse(all).map(x=>[x[0],x])),m=new Map(parse(meta).filter(x=>x.length===8).map(x=>[x[0],x]));
const lic=new Map(licenses.split(/\r?\n\r?\n/).map(e=>[e.split(/\r?\n/)[0],e]));
const hashes=s=>new Map(s.trim().split(/\r?\n/).map(l=>{const x=l.match(/^([a-f0-9]{64})\s+(.+)$/);if(!x)throw Error("bad checksum");return [x[2],x[1]]}));
const h=hashes(trackhash),t=hashes(tarhash);
const buckets=["happy","uplifting","energetic","inspiring","sad","melancholic","calm","meditative","relaxing","melodic"];
const pool=[];
for(const x of parse(mood)){
 const y=a.get(x[0]),z=m.get(x[0]),path=x[3],id=String(Number(x[0].slice(6)));
 if(!y||!z||y[1]!==x[1]||z[1]!==x[1]||y[2]!==x[2]||z[2]!==x[2]||+x[4]<60||+x[4]>360||x.slice(5).some(k=>["mood/theme---horror","mood/theme---sexy"].includes(k)))continue;
 const evidence=lic.get(path)||"",url=evidence.split(/\r?\n/)[2]?.match(/https?:\/\/[^\s]+/)?.[0]||"";
 if(evidence.split(/\r?\n/)[1]?.match(/jamendo\.com\/track\/(\d+)/)?.[1]!==id||!/^https?:\/\/creativecommons\.org\/licenses\/(by|by-sa|by-nc|by-nc-sa)\//.test(url)||!h.has(path))continue;
 const group=path.split("/")[0],tar="autotagging_moodtheme_audio-"+group+".tar";if(!t.has(tar))continue;
 const tags=x.slice(5).map(v=>v.replace("mood/theme---",""));if(!tags.some(k=>buckets.includes(k)))continue;
 pool.push({track_id:x[0],jamendo_id:id,title:z[3],artist:z[4],artist_id:x[1],album:z[5],duration_seconds:x[4],dataset_audio_path:path,group,source_mood_tags:tags.join(";"),source_genres:y.slice(5).filter(v=>v.startsWith("genre---")).map(v=>v.slice(8)).join(";"),archival_license:url,expected_mp3_sha256:h.get(path),official_tar:tar,expected_tar_sha256:t.get(tar),audio_downloaded:"NO",analysis_status:"PENDING",strict_ready:"NO",tags});
}
const groups=[...new Set(pool.map(x=>x.group))].sort();
// Select a minimum-ish set of packages for a 30-track pilot, 3 per bucket.
const quota=3;
function allocate(groups){
 const p=pool.filter(x=>groups.includes(x.group)),used=new Set(),artistUse=new Map(),out=[];
 const order=[...buckets].sort((x,y)=>p.filter(r=>r.tags.includes(x)).length-p.filter(r=>r.tags.includes(y)).length||x.localeCompare(y));
 for(const k of order)for(let i=0;i<quota;i++){
 const list=p.filter(r=>r.tags.includes(k)&&!used.has(r.expected_mp3_sha256)).sort((x,y)=>(artistUse.get(x.artist_id)||0)-(artistUse.get(y.artist_id)||0)||Math.abs(+x.duration_seconds-180)-Math.abs(+y.duration_seconds-180)||x.track_id.localeCompare(y.track_id));
 if(!list.length)break;const x=list[0];used.add(x.expected_mp3_sha256);artistUse.set(x.artist_id,(artistUse.get(x.artist_id)||0)+1);const {tags,...rest}=x;out.push({...rest,sampling_bucket:k});
 }
 return out;
}
let selected=[],rows=[];while(rows.length<30&&selected.length<groups.length){
 let best=null,bestRows=[];for(const g of groups.filter(g=>!selected.includes(g))){
 const r=allocate([...selected,g]);if(best===null||r.length>bestRows.length||r.length===bestRows.length&&new Set(r.map(x=>x.artist_id)).size>new Set(bestRows.map(x=>x.artist_id)).size){best=g;bestRows=r}
 }
 selected.push(best);rows=bestRows;
}
if(rows.length!==30)throw Error("insufficient candidates");
return {pool:pool.length,groups:selected,rows};
}
const result=compactSelect(...process.argv.slice(2,8).map(p=>fs.readFileSync(p,"utf8")));
const r=result.rows,h=Object.keys(r[0]),esc=x=>'"'+String(x??"").replace(/"/g,'""')+'"';
console.log([h.map(esc).join(","),...r.map(x=>h.map(k=>esc(x[k])).join(","))].join("\n"));
