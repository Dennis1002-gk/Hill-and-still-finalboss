global.window=global;global.localStorage={getItem(){return null},setItem(){},removeItem(){}};for(const f of ['ai/recommender.js','data/sounds.js','data/listening-catalog.js','data/playback-links.js','playback.js','ai/discovery-v24.js','ai/discovery-ui.js'])require('../'+f);
const result=(()=>{const e=HSDiscovery,ui=HSDiscoveryUI,args={engine:HSRecommender,sounds:SOUNDS,activeIds:HS_LISTENING_CATALOG.map(x=>x[0]),hasSource:id=>{const p=HSPlayback.sourcesFor(id);return !!(p.youtube||p.spotify)}};
let checks=0;function ok(v,m){if(!v)throw Error(m);checks++;}
const ids=x=>x.map(r=>r.sound.id),keys=x=>x.map(r=>e.identity(r.sound));
const goals=['calm','focus','energize','uplift','release','maintain'],genres=['any','ballad','pop','rap','rock','electronic','instrumental','nature','rnb','jazz','country','indie'];
let profiles=0,retainedTotal=0,emptyAfterExpand=0,oldEmptyAfterExpand=0,refreshRepeats=0,filterViolations=0;
for(const [i,goal] of goals.entries())for(const [j,genre] of genres.entries()){
 const user={goal,genre,stress:[3,5,8][(i+j)%3],energy:[2,3,4][(i+j)%3],mood:['tense','neutral','low','positive','restless'][(i+j)%5]};profiles++;
 const strict=e.catalogRank({...args,user});let current=e.planBatch(strict.items).items;const seenIds=ids(current),seenKeys=keys(current);
 const expanded=e.catalogRank({...args,user,allowLow:true,allowRelated:true});const p=e.planBatch(expanded.items,{current,seenIds,seenKeys,trigger:'filter_change'});
 ok(current.every(x=>ids(p.items).includes(x.sound.id)),'Retain on expansion');retainedTotal+=current.length;ok(p.items.length<=5,'cap');
 if(!p.items.length)emptyAfterExpand++;if(!e.select(expanded.items,{seenIds,seenKeys}).length)oldEmptyAfterExpand++;
 const n=e.planBatch(strict.items,{current:p.items,seenIds:[...seenIds,...ids(p.items)],seenKeys:[...seenKeys,...keys(p.items)],trigger:'filter_change'});
 ok(n.items.every(x=>x.discovery.exact&&x.discovery.quality>0),'Strict after narrowing');
 ok(current.every(x=>ids(n.items).includes(x.sound.id)),'Return retained strict');
 ok(new Set(keys(n.items)).size===n.items.length,'unique');
 const r=e.planBatch(expanded.items,{current:p.items,seenIds:ids(p.items),seenKeys:keys(p.items),trigger:'refresh'});
 if(r.hasFresh||JSON.stringify(ids(r.items))!==JSON.stringify(ids(p.items)))ok(r.items.every(x=>!ids(p.items).includes(x.sound.id)&&!keys(p.items).includes(e.identity(x.sound))),'Refresh fresh or retain current');
 if(p.items.length){const target=p.items[0];const excluded=e.catalogRank({...args,user,allowLow:true,allowRelated:true,excludedIds:[target.sound.id],excludedKeys:[e.identity(target.sound)]});const q=e.planBatch(excluded.items,{current:p.items.filter(x=>x!==target),seenIds:ids(p.items),seenKeys:keys(p.items),trigger:'feedback_skip'});ok(!keys(q.items).includes(e.identity(target.sound)),'reject identity');ok(p.items.slice(1).every(x=>ids(q.items).includes(x.sound.id)),'retain others');}
 const ex=e.planBatch(expanded.items,{current:p.items,seenIds:ids(expanded.items),seenKeys:keys(expanded.items),trigger:'refresh'});ok(!ex.hasFresh&&ids(ex.items).join()===ids(p.items).join(),'exhausted refresh retains current');
}
const stats={goalCandidates:220,exactCandidates:0,exactHigherConfidence:0,lowerConfidence:220,eligible:0};
ok(ui.describe(stats,[],{genre:'Ballad'}).guidance.includes('cả hai'),'both needed');
ok(ui.describe(stats,[],{allowRelated:true}).guidance.includes('bài tham khảo'),'remaining low');
ok(ui.describe(stats,[],{allowLow:true}).guidance.includes('thể loại khác'),'remaining genre');
const item={discovery:{exact:true,quality:1}};const v=ui.describe({...stats,eligible:1,exactCandidates:1,exactHigherConfidence:1},[item],{exhausted:true,hasFresh:false});ok(v.title.includes('1 bài')&&v.showRestart&&!v.showRefresh,'exhausted nonempty');
ok(e.version==='2.7.0-preview'&&HSRecommender.version==='2.3.0','versions');
return {checks,profiles,retainedTotal,emptyAfterExpand,oldEmptyAfterExpand};})();console.log(result);
