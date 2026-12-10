/* Exact genre must remain preferred when both expansion choices are enabled. */
function run(w){
 const e=w.HSDiscovery,engine=w.HSRecommender;
 const base={engine,sounds:w.SOUNDS,activeIds:w.HS_LISTENING_CATALOG.map(x=>x[0]),hasSource:id=>{const p=w.HSPlayback.sourcesFor(id);return !!(p.youtube||p.spotify)},sourcesFor:id=>w.HSPlayback.sourcesFor(id)};
 let checks=0,profiles=0,full=0,wrongGenre=0;const ok=(x,m)=>{if(!x)throw Error(m);checks++};
 for(const [i,goal] of ['calm','focus','energize','uplift','release','maintain'].entries())for(const [j,genre] of ['any','ballad','pop','rap','rock','electronic','instrumental','nature','rnb','jazz','country','indie'].entries()){
 const k=(i+j)%3;
 for(const user of [{mood:'neutral',goal,genre,stress:5,energy:3},{mood:['tense','low','positive'][k],goal,genre,stress:[0,7,10][k],energy:[1,3,5][k]}]){
 const args={...base,user,allowReference:true},same=e.planBatch(e.rankForDiscovery(args).items).items;
 const rank=e.rankForDiscovery({...args,allowRelated:true}),batch=e.planBatch(rank.items).items;
 profiles++;full+=Number(batch.length===5);
 const n=batch.filter(r=>r.discovery.exact).length;wrongGenre+=Number(n<same.length);
 ok(n===same.length,'genre priority '+goal+'/'+genre);
 const firstOther=rank.items.findIndex(r=>!r.discovery.exact);
 ok(firstOther<0||rank.items.slice(firstOther).every(r=>!r.discovery.exact),'exact tier ordered');
 ok(batch.every(r=>r.discovery.quality||r.discovery.reference&&e.referenceEvidence(r.sound,base.sourcesFor)),'evidence preserved');
 ok(batch.every(r=>r.sound.id!=='S009'),'held item absent');
 ok(new Set(batch.map(r=>e.identity(r.sound))).size===batch.length,'unique tracks');
 }}
 return {checks,profiles,full,wrongGenre};
}
global.window=global;global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
for(const p of ['ai/recommender.js','data/sounds.js','data/listening-catalog.js','data/playback-links.js','playback.js','ai/discovery-v24.js'])require('../'+p);
console.log(JSON.stringify(run(global),null,2));
