function run(w){
 const e=w.HSDiscovery,engine=w.HSRecommender;
 const base={engine,sounds:w.SOUNDS,activeIds:w.HS_LISTENING_CATALOG.map(x=>x[0]),hasSource:id=>{const s=w.HSPlayback.sourcesFor(id);return !!(s.youtube||s.spotify)},sourcesFor:id=>w.HSPlayback.sourcesFor(id)};
 let checks=0;const ok=(x,m)=>{if(!x)throw Error(m);checks++};
 let remaining=0,recovered=0,full=0,existingUnchanged=0;
 for(const mood of ['neutral','low','tense','positive','restless'])for(const goal of ['calm','focus','energize','uplift','release','maintain'])for(const genre of ['any','ballad','pop','rap','rock','electronic','instrumental','nature','rnb','jazz','country','indie']){
 const a={...base,user:{mood,goal,genre,stress:5,energy:3},allowReference:true};const rank=e.rankForDiscovery(a),batch=e.planBatch(rank.items);
 const offer=e.genreRecovery(a);
 if(batch.items.length){ok(!offer.available,'no genre offer for existing results');existingUnchanged++;continue;}
 remaining++;ok(offer.available&&!offer.requiresReference,'explicit genre-only choice');const expanded=e.rankForDiscovery({...a,allowRelated:true}),p=e.planBatch(expanded.items);
 ok(p.items.length===offer.count,'offer matches batch');ok(p.items.every(r=>!r.discovery.exact),'explicit out-of-genre labels');ok(p.items.every(r=>r.discovery.quality||e.referenceEvidence(r.sound,base.sourcesFor)),'evidence constraint');
 ok(p.items.every(r=>r.sound.id!=='S009'),'review hold');ok(p.items.every(r=>goal!=='energize'||r.sound.energy>=4&&r.sound.valence>=.5),'energize gate');ok(p.items.every(r=>goal!=='uplift'||r.sound.valence>=.5),'uplift gate');
 recovered+=Number(p.items.length>0);full+=Number(p.items.length===5);
 const blocked={...a,excludedIds:expanded.items.map(r=>r.sound.id)};ok(!e.genreRecovery(blocked).available,'exclusions honored');
 }
 const strict={...base,user:{mood:'neutral',goal:'energize',genre:'ballad',stress:5,energy:3}};
 const offer=e.genreRecovery(strict);ok(offer.available&&offer.requiresReference,'requires separate reference consent');
 const accepted=e.genreRecovery({...strict,allowReference:true});
 ok(accepted.available&&!accepted.requiresReference&&accepted.includesReference,'reference disclosure remains after consent');
 ok(!e.genreRecovery({...strict,allowRelated:true}).available,'already expanded');
 ok(!e.genreRecovery({...strict,user:{...strict.user,genre:'any'}}).available,'no expansion for any');
 return {checks,remaining,recovered,full,existingUnchanged};
}
global.window=global;global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
for(const p of ['ai/recommender.js','data/sounds.js','data/listening-catalog.js','data/playback-links.js','playback.js','ai/discovery-v24.js'])require('../'+p);
console.log(JSON.stringify(run(global),null,2));
