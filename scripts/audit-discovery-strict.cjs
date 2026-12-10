/* Strict discovery coverage audit, real catalog / synthetic inputs. Run: node scripts/audit-discovery-strict.cjs */
global.window=global;
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
for(const path of ['ai/recommender.js','data/sounds.js','data/listening-catalog.js','data/playback-links.js','playback.js','ai/discovery-v24.js'])require('../'+path);
const e=HSDiscovery,engine=HSRecommender,sounds=SOUNDS;
const args={engine,sounds,activeIds:HS_LISTENING_CATALOG.map(x=>x[0]),hasSource:id=>{const s=HSPlayback.sourcesFor(id);return !!(s.youtube||s.spotify)}};
const goals=['calm','focus','energize','uplift','release','maintain'],genres=['any','ballad','pop','rap','rock','electronic','instrumental','nature','rnb','jazz','country','indie'],moods=['neutral','low','tense','positive','restless'];
const totals={profiles:0,empty:0,short:0,full:0,noGoalOrSource:0,genre:0,confidence:0,other:0,errors:0,nonemptyAfterRejectAll:0,exhaustedAfterRejectAll:0},byGoal={},byGenre={},emptyCases=[];
for(const mood of moods)for(const goal of goals)for(const genre of genres){
 const user={mood,goal,genre,stress:5,energy:3};totals.profiles++;
 try{
 const r=e.catalogRank({...args,user}),batch=e.planBatch(r.items),n=batch.items.length;
 if(!n){const reason=!r.stats.goalCandidates?'noGoalOrSource':!r.stats.exactCandidates?'genre':!r.stats.exactHigherConfidence?'confidence':'other';totals.empty++;totals[reason]++;emptyCases.push({user,reason,stats:r.stats});}else if(n===5)totals.full++;else totals.short++;
 for(const [o,k] of [[byGoal,goal],[byGenre,genre]]){o[k]??={n:0,empty:0,full:0};o[k].n++;o[k].empty+=Number(!n);o[k].full+=Number(n===5);}
 if(n){const seenIds=batch.items.map(x=>x.sound.id),seenKeys=batch.items.map(x=>e.identity(x.sound));const remaining=r.items.filter(x=>!seenKeys.includes(e.identity(x.sound)));const after=e.planBatch(remaining,{seenIds,seenKeys,trigger:'feedback_skip'});totals[after.items.length?'nonemptyAfterRejectAll':'exhaustedAfterRejectAll']++;}
 }catch(error){totals.errors++;emptyCases.push({user,error:String(error)});}
}
const counts={};for(const t of engine.normalizeLibrary(sounds)){const k=t.confidence+'|'+(t.valence===null?'missing':t.valence>=.5?'positive':'negative');counts[k]=(counts[k]||0)+1;}
const result={engine:engine.version,discovery:e.version,catalog:sounds.length,listening:HS_LISTENING_CATALOG.length,sourceMapped:engine.normalizeLibrary(sounds).filter(t=>args.hasSource(t.id)).length,totals,byGoal,byGenre,counts,emptyCases};
console.log(JSON.stringify(result,null,2));
if(totals.errors)process.exitCode=1;
