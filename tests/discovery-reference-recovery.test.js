/* Real catalog, synthetic input matrix. No network or participant data. */
function run(w){
 const e=w.HSDiscovery,engine=w.HSRecommender;
 const args={engine,sounds:w.SOUNDS,activeIds:w.HS_LISTENING_CATALOG.map(x=>x[0]),hasSource:id=>{const p=w.HSPlayback.sourcesFor(id);return !!(p.youtube||p.spotify)},sourcesFor:id=>w.HSPlayback.sourcesFor(id)};
 let checks=0;const ok=(x,m)=>{if(!x)throw Error(m);checks++};const ids=x=>JSON.stringify(x.map(r=>r.sound.id));
 const result={strict:{empty:0,short:0,full:0},reference:{empty:0,short:0,full:0},positive:{n:0,empty:0,full:0},diagnosis:{},feedbackExhausted:0,historyExhausted:0};
 for(const mood of ['neutral','low','tense','positive','restless'])for(const goal of ['calm','focus','energize','uplift','release','maintain'])for(const genre of ['any','ballad','pop','rap','rock','electronic','instrumental','nature','rnb','jazz','country','indie']){
 const a={...args,user:{mood,goal,genre,stress:5,energy:3}},old=e.catalogRank(a),strict=e.rankForDiscovery(a),ref=e.rankForDiscovery({...a,allowReference:true}),p=e.planBatch(strict.items),q=e.planBatch(ref.items);
 ok(ids(old.items)===ids(strict.items),'strict unchanged');ok(ref.items.every(r=>r.discovery.exact),'no genre expansion');ok(ref.items.filter(r=>!r.discovery.quality).every(r=>r.discovery.reference&&e.referenceEvidence(r.sound,args.sourcesFor)&&!r.discovery.incomplete),'reference gate');ok(q.items.every(r=>r.sound.id!=='S009'),'manual hold');ok(q.items.length>=p.items.length,'coverage');
 for(const [k,b] of [['strict',p],['reference',q]])result[k][b.items.length===0?'empty':b.items.length===5?'full':'short']++;
 if(['energize','uplift'].includes(goal)){result.positive.n++;result.positive.empty+=Number(!q.items.length);result.positive.full+=Number(q.items.length===5);ok(q.items.every(r=>r.sound.valence>=.5),'positive valence gate');}
 if(!p.items.length){const d=e.diagnoseEmpty(a,strict,p);result.diagnosis[d]=(result.diagnosis[d]||0)+1;}else{
 const a2={...a,excludedIds:strict.items.map(r=>r.sound.id)},s2=e.rankForDiscovery(a2);ok(e.diagnoseEmpty(a2,s2,e.planBatch(s2.items))==='feedback_exhausted','feedback exhaustion');result.feedbackExhausted++;
 const p2=e.planBatch(strict.items,{seenIds:strict.items.map(r=>r.sound.id),trigger:'initial'});ok(e.diagnoseEmpty(a,strict,p2)==='history_exhausted','history exhaustion');result.historyExhausted++;}
 }
 const valid={id:'x',valence:.7,source:'SpotifyTracks2022;MoodGoalHeuristic;abcdefghijklmnopqrstuv'};
 const matching=()=>({spotify:'abcdefghijklmnopqrstuv'});
 ok(e.referenceEvidence(valid,matching),'matching provenance');
 ok(!e.referenceEvidence({...valid,valence:null},matching),'null rejected');
 ok(!e.referenceEvidence({...valid,source:'Editorial;abcdefghijklmnopqrstuv'},matching),'editorial rejected');
 ok(!e.referenceEvidence(valid,()=>({spotify:'0123456789012345678901'})),'mismatch rejected');
 ok(!e.referenceEvidence(valid,undefined),'missing source rejected');
 ok(!e.referenceEvidence({...valid,source:valid.source+';0123456789012345678901'},matching),'ambiguous source rejected');
 const ui=w.HSDiscoveryUI;const stats={goalCandidates:0,exactCandidates:0,exactHigherConfidence:0,lowerConfidence:0,eligible:0,referenceExact:0,referenceOther:0};
 ok(ui.describe(stats,[],{diagnosis:'feedback_exhausted'}).title.includes('phản hồi'),'feedback message');
 ok(ui.describe({...stats,eligible:2},[],{diagnosis:'history_exhausted'}).showRestart,'history restart');
 return {checks,...result};
}
global.window=global;global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
for(const p of ['ai/recommender.js','data/sounds.js','data/listening-catalog.js','data/playback-links.js','playback.js','ai/discovery-v24.js','ai/discovery-ui.js'])require('../'+p);
console.log(JSON.stringify(run(global),null,2));
