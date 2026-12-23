/* One-pass ranking must match an equivalent two-pass implementation of current policy. */
function run(w){
 const e=w.HSDiscovery,engine=w.HSRecommender;
 const args={sounds:w.SOUNDS,activeIds:w.HS_LISTENING_CATALOG.map(x=>x[0]),hasSource:id=>{const p=w.HSPlayback.sourcesFor(id);return !!(p.youtube||p.spotify)},sourcesFor:id=>w.HSPlayback.sourcesFor(id)};
 let beforeCalls=0,afterCalls=0,checks=0,profiles=0;
 const ok=(x,m)=>{if(!x)throw Error(m);checks++};
 const wrap=cb=>({...engine,recommendByCondition(...a){cb();return engine.recommendByCondition(...a)}});
 function prior(a){
 const strict=e.catalogRank({...a,allowLow:false}),expanded=e.catalogRank({...a,allowLow:true,allowRelated:true});
 const refs=expanded.items.filter(r=>!r.discovery.quality&&!r.discovery.incomplete&&e.referenceEvidence(r.sound,a.sourcesFor)).map(r=>({...r,discovery:{...r.discovery,reference:true},reason:r.reason+' Dữ liệu lịch sử có mã Spotify trùng nguồn phát đã lưu; chưa kiểm chứng độc lập.'}));
 const exactReferences=refs.filter(r=>r.discovery.exact);
 const combined=a.allowReference?[...strict.items,...refs.filter(r=>r.discovery.exact||a.allowRelated)]:strict.items;
 const items=a.allowRelated&&a.allowReference?combined.filter(r=>r.discovery.exact).concat(combined.filter(r=>!r.discovery.exact)):combined;
 return {...strict,items,exactReferences,stats:{...strict.stats,eligible:items.length,referenceExact:exactReferences.length,referenceOther:refs.length-exactReferences.length}};
 }
 for(const [i,goal] of ['calm','focus','energize','uplift','release','maintain'].entries())for(const [j,genre] of ['any','ballad','pop','rap','rock','electronic','instrumental','nature','rnb','jazz','country','indie'].entries()){
 const k=(i+j)%3;
 const user={mood:['neutral','tense','positive'][k],goal,genre,stress:[0,7,10][k],energy:[1,3,5][k]};profiles++;
 const opts={...args,user,excludedIds:['S005','S670'],likedIds:['S001'],feedback:[{id:'S001',vote:'like'},{id:'S005',vote:'dislike'}]};
 for(const [allowReference,allowRelated] of [[false,false],[true,false],[true,true],[false,true]]){
 const a={...opts,allowReference,allowRelated};
 const old=prior({...a,engine:wrap(()=>beforeCalls++)}),now=e.rankForDiscovery({...a,engine:wrap(()=>afterCalls++)});
 ok(JSON.stringify(old)===JSON.stringify(now),'whole rank/stat parity '+goal+'/'+genre);
 ok(JSON.stringify(e.planBatch(old.items))===JSON.stringify(e.planBatch(now.items)),'playlist parity');
 }
 }
 ok(beforeCalls===576&&afterCalls===288,'one engine scoring call per rank');
 return {checks,profiles,flagCombinations:profiles*4,beforeCalls,afterCalls};
}
global.window=global;global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
for(const p of ['ai/recommender.js','data/sounds.js','data/listening-catalog.js','data/playback-links.js','playback.js','ai/discovery-v24.js'])require('../'+p);
console.log(JSON.stringify(run(global),null,2));
