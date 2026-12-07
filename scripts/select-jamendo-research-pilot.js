"use strict";
const fs=require("node:fs");
function select(mood,all,meta){
 const parse=s=>s.trimEnd().split(/\r?\n/).slice(1).map(x=>x.split("\t"));
 const A=new Map(parse(all).map(x=>[x[0],x])),M=new Map(parse(meta).filter(x=>x.length===8).map(x=>[x[0],x]));
 const pool=parse(mood).filter(x=>A.has(x[0])&&M.has(x[0])&&+x[4]>=60&&+x[4]<=360&&A.get(x[0])[1]===x[1]&&M.get(x[0])[1]===x[1]&&M.get(x[0])[2]===x[2]&&A.get(x[0])[2]===x[2]);
 const buckets=["happy","uplifting","energetic","inspiring","sad","melancholic","calm","meditative","relaxing","melodic"];
 const candidates=pool.filter(x=>!x.slice(5).some(t=>["mood/theme---horror","mood/theme---sexy"].includes(t)));
 const groups=new Map(buckets.map(k=>[k,candidates.filter(x=>x.slice(5).includes("mood/theme---"+k))]));
 const artistCount=k=>new Set(groups.get(k).map(x=>x[1])).size;
 const order=[...buckets].sort((a,b)=>artistCount(a)-artistCount(b)||a.localeCompare(b));
 const genre=x=>A.get(x[0]).slice(5).filter(t=>t.startsWith("genre---")).map(t=>t.slice(8));
 const used=new Set(),artistUse=new Map(),genreCounts=new Map(),chosen=[];
 // Fill scarce buckets first; prioritize unused artists, then underrepresented genre tags.
 for(const k of order)for(let round=0;round<10;round++){
  const list=groups.get(k).filter(x=>!used.has(x[0]));
  const score=z=>{const g=genre(z);return 1000*(artistUse.get(z[1])||0)+(g.length?Math.min(...g.map(t=>genreCounts.get(t)||0)):100)+Math.abs(+z[4]-180)/1000};
  list.sort((x,y)=>score(x)-score(y)||x[0].localeCompare(y[0]));
  const x=list[0];if(!x)throw Error("insufficient candidates "+k+" at round "+round);
  const t=A.get(x[0]),d=M.get(x[0]),g=genre(x);
  used.add(x[0]);artistUse.set(x[1],(artistUse.get(x[1])||0)+1);for(const a of g)genreCounts.set(a,(genreCounts.get(a)||0)+1);
  chosen.push({track_id:x[0],jamendo_id:String(Number(x[0].slice(6))),artist_id:x[1],album_id:x[2],title:d[3],artist:d[4],album:d[5],release_date:d[6],source_url:d[7],dataset_audio_path:x[3],duration_seconds:x[4],sampling_bucket:k,source_mood_tags:x.slice(5).map(t=>t.replace("mood/theme---","")).join(";"),source_genres:g.join(";"),source_instruments:t.slice(5).filter(x=>x.startsWith("instrument---")).map(x=>x.replace("instrument---","")).join(";"),license_url:"",download_allowed:"UNKNOWN",audio_sha256:"",audio_analyzed:"NO",valence:"",arousal:"",ood:"UNKNOWN",content_review:"PENDING",strict_ready:"NO"});
 }
 return {rows:chosen,pool:pool.length,filtered:candidates.length,available:Object.fromEntries([...groups].map(([k,v])=>[k,v.length])),genres:Object.fromEntries(genreCounts),max_artist_tracks:Math.max(...artistUse.values())};
}
const result=select(...process.argv.slice(2,5).map(p=>fs.readFileSync(p,"utf8")));
const rows=result.rows,h=Object.keys(rows[0]),esc=x=>'"'+String(x??"").replace(/"/g,'""')+'"';
console.log([h.map(esc).join(","),...rows.map(x=>h.map(k=>esc(x[k])).join(","))].join("\n"));
