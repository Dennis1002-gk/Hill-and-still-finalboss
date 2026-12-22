/* HILL AND STILL — isolated discovery prototype. No research scoring or storage. */
function createTasteEngine(){
  "use strict";
  const VERSION="1.0.0-prototype";
  const norm=x=>typeof x==="string"?x.trim().normalize("NFC").toLowerCase():"";
  const finite=x=>typeof x==="number"&&Number.isFinite(x);
  const unit=x=>finite(x)&&x>=0&&x<=1;
  const eligible=t=>!!t&&typeof t.id==="string"&&t.id.trim()&&typeof t.recordingId==="string"&&t.recordingId.trim()&&t.identityVerified===true&&t.featureUseAuthorized===true&&t.schoolReviewed===true&&t.playbackVerified===true;
  const fields=[
    ["tempoBpm",.25,x=>finite(x)&&x>=30&&x<=300,(a,b)=>Math.max(0,1-Math.abs(Math.log2(a/b)))],
    ["energy",.25,unit,(a,b)=>1-Math.abs(a-b)],
    ["valence",.20,unit,(a,b)=>1-Math.abs(a-b)],
    ["arousal",.15,unit,(a,b)=>1-Math.abs(a-b)],
    ["acousticness",.15,unit,(a,b)=>1-Math.abs(a-b)]
  ];
  function observation(track,key){
    const f=track.features?.[key];
    if(!f||f.authorized!==true||f.recordingId!==track.recordingId||!norm(f.method)||!norm(f.source)||!norm(f.segment))return null;
    return f;
  }
  function comparable(a,b){return a&&b&&a.method===b.method&&a.segment===b.segment;}
  function melodyScore(a,b){
    const x=observation(a,"melodyEmbedding"),y=observation(b,"melodyEmbedding");
    if(!comparable(x,y)||!Array.isArray(x.value)||!Array.isArray(y.value)||x.value.length!==y.value.length||x.value.length<2||x.value.length>2048||!x.value.every(finite)||!y.value.every(finite))return null;
    const magnitude=v=>Math.hypot(...v);
    const nx=magnitude(x.value),ny=magnitude(y.value);
    if(!finite(nx)||!finite(ny)||nx===0||ny===0)return null;
    const cosine=x.value.reduce((s,v,i)=>s+(v/nx)*(y.value[i]/ny),0);
    return Math.max(0,Math.min(1,(cosine+1)/2));
  }
  function compare(a,b){
    let sum=0,coverage=0;const matched=[];
    for(const [name,w,valid,score] of fields){
      const x=observation(a,name),y=observation(b,name);
      if(comparable(x,y)&&valid(x.value)&&valid(y.value)){
        sum+=w*score(x.value,y.value);coverage+=w;matched.push(name);
      }
    }
    const melody=melodyScore(a,b);
    if(coverage<.60&&melody===null)return null;
    const descriptors=coverage>=.60?sum/coverage:null;
    const similarity=melody===null?descriptors:descriptors===null?melody:.60*melody+.40*descriptors;
    return {similarity,melody,coverage,matched,kind:melody!==null?(descriptors===null?"melody_embedding":"melody_and_descriptors"):"descriptor_only"};
  }
  function recommend({tracks=[],likedIds=[],excludedIds=[],mode="similar",limit=5}={}){
    if(!["similar","discover"].includes(mode))throw new RangeError("Unknown mode");
    if(!Array.isArray(tracks)||!Array.isArray(likedIds)||!Array.isArray(excludedIds))throw new TypeError("Expected arrays");
    if(!Number.isInteger(limit)||limit<1||limit>20)throw new RangeError("Invalid limit");
    const byId=new Map(),seen=new Set();
    for(const t of tracks){if(!eligible(t))continue;if(seen.has(t.id))throw new Error("Duplicate eligible ID "+t.id);seen.add(t.id);byId.set(t.id,t);}
    const likes=new Set(likedIds),exclude=new Set([...likedIds,...excludedIds]);
    const anchors=[...likes].map(id=>byId.get(id)).filter(Boolean);
    if(!anchors.length)return {version:VERSION,mode,status:"no_eligible_seed",results:[]};
    const seedRecordings=new Set(anchors.map(x=>x.recordingId));
    const ranked=[];
    for(const t of byId.values()){
      if(exclude.has(t.id)||seedRecordings.has(t.recordingId))continue;
      const matches=anchors.map(a=>({a,comparison:compare(a,t)})).filter(x=>x.comparison).sort((a,b)=>b.comparison.similarity-a.comparison.similarity||a.a.id.localeCompare(b.a.id));
      if(!matches.length)continue;
      const {a,comparison:c}=matches[0];
      const novelArtist=!!norm(t.artist)&&anchors.every(x=>norm(x.artist)&&norm(x.artist)!==norm(t.artist));
      const novelGenre=!!norm(t.genre)&&anchors.every(x=>norm(x.genre)&&norm(x.genre)!==norm(t.genre));
      if(mode==="discover"&&(!novelArtist&&!novelGenre||c.similarity<.55))continue;
      const score=mode==="discover"?.75*c.similarity+.15*Number(novelArtist)+.10*Number(novelGenre):c.similarity;
      ranked.push({id:t.id,recordingId:t.recordingId,title:t.title,artist:t.artist,seedId:a.id,score,similarity:c.similarity,melodySimilarity:c.melody,featureCoverage:c.coverage,comparedFields:c.matched,kind:c.kind,novelArtist,novelGenre});
    }
    ranked.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
    const selected=[],records=new Set(),artists=new Map();
    for(const r of ranked){
      const key=norm(r.artist)||r.id;
      if(records.has(r.recordingId)||artists.get(key)>=2)continue;
      selected.push(r);records.add(r.recordingId);artists.set(key,(artists.get(key)||0)+1);
      if(selected.length===limit)break;
    }
    return {version:VERSION,mode,status:selected.length?"ok":"insufficient_comparable_evidence",results:selected};
  }
  return Object.freeze({VERSION,compare,recommend});
}
const HSTasteDiscovery=createTasteEngine();
if(typeof module!=="undefined"&&module.exports)module.exports=HSTasteDiscovery;
else if(typeof window!=="undefined")window.HSTasteDiscovery=HSTasteDiscovery;
