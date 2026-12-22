/* Synthetic fixtures only. */
const test=require("node:test");
const assert=require("node:assert/strict");
const engine=require("../ai/taste-discovery.js");
function runTasteTests(engine){
  let count=0;
  const check=(name,fn)=>{if(!fn())throw Error(name);count++;};
  const track=(id,artist,genre,values,extra={})=>({id,recordingId:id,title:id,artist,genre,identityVerified:true,featureUseAuthorized:true,schoolReviewed:true,playbackVerified:true,features:Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{value:v,recordingId:id,method:"fixture-v1",source:"synthetic",segment:"full",authorized:true}])),...extra});
  const v={tempoBpm:100,energy:.4,valence:.6,arousal:.4,acousticness:.8};
  const a=track("a","A","pop",v),b=track("b","A","pop",v),c=track("c","B","jazz",{...v,tempoBpm:105}),d=track("d","C","rock",{tempoBpm:200,energy:1,valence:0,arousal:1,acousticness:0}),no=track("no","B","pop",v,{featureUseAuthorized:false});
  const request=(tracks=[a,b,c,d,no],opts={})=>engine.recommend({tracks,likedIds:["a"],...opts});
  check("similar prefers closest",()=>request().results[0].id==="b");
  check("discover chooses different artist/style",()=>request(undefined,{mode:"discover"}).results[0].id==="c");
  check("seed excluded",()=>request().results.every(x=>x.id!=="a"));
  check("unauthorized excluded",()=>request().results.every(x=>x.id!=="no"));
  check("explicit exclusion honored",()=>request(undefined,{excludedIds:["b"]}).results.every(x=>x.id!=="b"));
  check("no seed does not guess",()=>request(undefined,{likedIds:[]}).status==="no_eligible_seed");
  check("missing evidence not zero or perfect",()=>engine.compare(a,track("x","C","pop",{tempoBpm:100}))===null);
  check("different methods not compared",()=>{const x=track("x","C","pop",v);Object.values(x.features).forEach(f=>f.method="other");return engine.compare(a,x)===null;});
  check("wrong recording evidence rejected",()=>{const x=track("x","C","pop",v);Object.values(x.features).forEach(f=>f.recordingId="wrong");return engine.compare(a,x)===null;});
  check("descriptor-only not melody",()=>request().results[0].kind==="descriptor_only"&&request().results[0].melodySimilarity===null);
  check("melody embedding valid",()=>{const x=track("x","A","pop",{melodyEmbedding:[1,0]}),y=track("y","B","jazz",{melodyEmbedding:[1,0]});return engine.compare(x,y).melody===1;});
  check("zero vector refused",()=>engine.compare(track("x","A","pop",{melodyEmbedding:[0,0]}),track("y","B","jazz",{melodyEmbedding:[1,0]}))===null);
  check("same recording removed",()=>request([a,{...b,recordingId:"a"}]).results.length===0);
  check("playback unverified excluded",()=>request([a,{...c,playbackVerified:false}]).results.length===0);
  check("artist cap",()=>request([a,b,track("e","A","pop",v),track("f","A","pop",v)]).results.length===2);
  check("distinct recording dedup",()=>{const x={...b,id:"x"};return request([a,b,x]).results.length===1;});
  check("invalid values excluded",()=>engine.compare(a,track("x","B","pop",{tempoBpm:-5,energy:2,valence:NaN,arousal:null,acousticness:"0.8"}))===null);
  check("stable ranking",()=>JSON.stringify(request().results)===JSON.stringify(request([no,d,c,b,a]).results));
  check("no input mutation",()=>{const copy=JSON.stringify([a,b,c]);request([a,b,c]);return copy===JSON.stringify([a,b,c]);});
  return count;
}
test("taste discovery synthetic regression cases",()=>assert.equal(runTasteTests(engine),19));
