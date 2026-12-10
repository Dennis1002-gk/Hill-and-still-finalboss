function run(w,audit){
 const e=w.HSDiscovery,engine=w.HSRecommender,held=new Set(audit.heldTracks.map(x=>x.id)),normalized=engine.normalizeLibrary(w.SOUNDS);
 const args={engine,sounds:w.SOUNDS,activeIds:w.HS_LISTENING_CATALOG.map(x=>x[0]),hasSource:id=>{const s=w.HSPlayback.sourcesFor(id);return !!(s.youtube||s.spotify)},sourcesFor:id=>w.HSPlayback.sourcesFor(id)};
 let checks=0;const ok=(x,m)=>{if(!x)throw Error(m);checks++};
 ok(held.size===147,'unique evidence holds');let accepted=0;
 for(const t of normalized){const valid=e.referenceEvidence(t,args.sourcesFor);if(held.has(t.id))ok(!valid,'held '+t.id);if(valid)accepted++;}
 ok(accepted===580,'remaining reference evidence count');
 let strictEmpty=0,referenceEmpty=0,expandedEmpty=0,fullExpanded=0,profiles=0;
 for(const goal of ['calm','focus','energize','uplift','release','maintain'])for(const genre of ['any','ballad','pop','rap','rock','electronic','instrumental','nature','rnb','jazz','country','indie']){
 const a={...args,user:{mood:'neutral',goal,genre,stress:5,energy:3}};profiles++;
 const strict=e.rankForDiscovery(a),legacy=e.catalogRank(a);ok(JSON.stringify(strict.items.map(r=>r.sound.id))===JSON.stringify(legacy.items.map(r=>r.sound.id)),'strict unchanged');
 const ref=e.rankForDiscovery({...a,allowReference:true}),expanded=e.rankForDiscovery({...a,allowReference:true,allowRelated:true});
 for(const pool of [ref,expanded])ok(pool.items.every(r=>!r.discovery.reference||!held.has(r.sound.id)&&e.referenceEvidence(r.sound,args.sourcesFor)),'held excluded from entire candidate pool');
 strictEmpty+=Number(!e.planBatch(strict.items).items.length);referenceEmpty+=Number(!e.planBatch(ref.items).items.length);const batch=e.planBatch(expanded.items);expandedEmpty+=Number(!batch.items.length);fullExpanded+=Number(batch.items.length===5);
 }
 ok(expandedEmpty===0,'expanded matrix nonempty');ok(fullExpanded===profiles,'expanded matrix full');
 return {checks,profiles,accepted,strictEmpty,referenceEmpty,expandedEmpty,fullExpanded};
}
global.window=global;global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
for(const p of ['data/sounds.js','data/listening-catalog.js','data/playback-links.js','playback.js','ai/recommender.js','ai/discovery-v24.js'])require('../'+p);
console.log(JSON.stringify(run(global,require('../docs/results/discovery_conflict_gate_2026-12-10.json')),null,2));
