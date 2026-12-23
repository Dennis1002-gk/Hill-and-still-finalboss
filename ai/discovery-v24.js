/* HILL AND STILL — free discovery V2.8. Independent of frozen A/B/C/D research. */
(function(global){
  'use strict';
  const VERSION='2.8.0-preview';
  const W=Object.freeze({state:.2111,goal:.4350,preference:.3539});
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const norm=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
  const ascii=x=>norm(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
  const identity=s=>norm(s.title)+'|'+norm(s.artist);
  const artistKeys=s=>norm(s.artist).split(/\s*(?:,|;|\bfeat\.?\s|\bft\.?\s|\s&\s)\s*/).filter(Boolean);
  const quality=s=>s.confidence==='HIGH'?2:s.confidence==='MEDIUM'?1:0;
  const key=u=>ascii(u.genre||'any');
  function exactGenre(t,u){
    const p=key(u),g=t.canonicalGenre,sub=ascii(t.subgenre);
    if(p==='any')return true;
    if(p==='ballad')return /\bballad\b/.test(sub)||/\bballad\b/.test(ascii(t.Genre));
    // A recording can have both a primary genre and an explicit hybrid category.
    // Use the catalog's named tags without inferring features from artists or titles.
    if(p==='indie')return g==='indie'||/\bindie[ -](?:pop|rock|folk)\b/.test(sub);
    return g===({rap:'hiphop',instrumental:'classical',nature:'ambient'}[p]||p);
  }
  function focusDescriptor(t){
    return /\bpiano\b|\binstrumental\b|\borchestral\b|\bsolo cello\b|\bsolo guitar\b|\brain\b|\bnature sounds\b/.test(ascii(t.subgenre));
  }
  // Explicit, session-local signals. Similarity uses existing descriptors, not audio embeddings.
  function affinity(a,b) {
    const aa=artistKeys(a),bb=artistKeys(b);
    const sameArtist=aa.some(x=>bb.includes(x));
    const sameSub=!!ascii(a.subgenre)&&ascii(a.subgenre)===ascii(b.subgenre);
    const sameGenre=a.canonicalGenre===b.canonicalGenre;
    const energy=a.energy!=null&&b.energy!=null?Math.max(0,1-Math.abs(a.energy-b.energy)/4):0;
    const mood=a.moodTag&&a.moodTag===b.moodTag?1:0;
    return .40*Number(sameArtist)+.25*Number(sameSub)+.15*Number(sameGenre)+.12*energy+.08*mood;
  }
  function feedbackFit(track,feedback,byId){
    let sum=0,coverage=0;
    for(const x of feedback.slice(-30)){
      const seed=byId.get(x.id);
      if(!seed||!['like','dislike'].includes(x.vote))continue;
      const sim=affinity(track,seed);
      if(sim<.25)continue;
      sum+=(x.vote==='like'?1:-1)*sim;coverage+=sim;
    }
    return Math.round(clamp(sum/Math.max(1,coverage)*3,-3,3)*100)/100;
  }
  function catalogRank({engine,sounds,activeIds,hasSource,user,allowRelated=false,allowLow=false,excludedIds=[],excludedKeys=[],likedIds=[],feedback=[]}){
    if(!engine||!Array.isArray(sounds)||typeof hasSource!=='function')throw new TypeError('Missing catalog');
    const active=new Set(activeIds||[]),excluded=new Set(excludedIds),liked=new Set(likedIds);
    const normalized=engine.normalizeLibrary(sounds),byId=new Map(normalized.map(t=>[t.id,t])),blockedKeys=new Set(excludedKeys),likedArtists=new Set(normalized.filter(t=>liked.has(t.id)).flatMap(artistKeys));
    const goal=engine.userGoal(user),stress=Number(user.stress),energy=clamp(Number(user.energy)||3,1,5);
    const source=engine.recommendByCondition(sounds,user,'C');
    // Separate optional fallback for missing valence only. No synthetic valence.
    // It may contain mislabeled tracks: it always remains provisional.
    const sourceIds=new Set(source.map(r=>r.sound.id));
    const missingValence=new Set();
    if(['ENERGIZE','UPLIFT'].includes(goal)){
      for(const t of normalized){
        if(sourceIds.has(t.id)||t.id==='S009'||t.valence!==null||
          t.goal!=='UPLIFT'||t.moodTag!=='UPLIFTING'||t.energy==null||
          (goal==='ENERGIZE'&&t.energy<4))continue;
        const gate=engine.goalEligibility(t,user);
        if(gate.reason!=='positive_valence_missing_or_low')continue;
        missingValence.add(t.id);
        source.push(engine.scoreOne(t,user,null));
      }
    }
    const stats={screened:source.length,missingSource:0,goalConflict:0,goalCandidates:0,exactCandidates:0,exactHigherConfidence:0,lowerConfidence:0,missingValence:0,eligible:0};
    const items=[];
    for(const r of source){
      const t=r.sound;
      if(!active.has(t.id)||!hasSource(t.id)){stats.missingSource++;continue;}
      if(excluded.has(t.id)||blockedKeys.has(identity(t)))continue;
      let g=r.goalFit;
      if(goal==='MAINTAIN'){
        if(t.energy==null||Math.abs(t.energy-energy)>1||r.stateFit<75||!t.moodTag){stats.goalConflict++;continue;}
        g=r.stateFit;
      }else if(goal==='RELEASE'){
        if(t.goal!=='RELEASE'||g<75||(stress>=7&&(t.moodTag==='INTENSE'||t.energy>=4))){stats.goalConflict++;continue;}
      }else if(g<75){stats.goalConflict++;continue;}
      // Do not treat a positive goal label as measured evidence of listener benefit.
      if(!Number.isFinite(g)||!Number.isFinite(r.stateFit)||!Number.isFinite(r.preference)){stats.goalConflict++;continue;}
      const exact=exactGenre(t,user),incomplete=missingValence.has(t.id),q=incomplete?0:quality(t);
      if(incomplete)stats.missingValence++;
      stats.goalCandidates++;
      if(exact){stats.exactCandidates++;if(q>0)stats.exactHigherConfidence++;}
      if(q===0)stats.lowerConfidence++;
      if(!exact&&!allowRelated||q===0&&!allowLow)continue;
      const p=key(user)==='any'?70:exact?100:Math.min(70,r.preference);
      const score=Math.round((W.state*r.stateFit+W.goal*g+W.preference*p)*10)/10;
      const familiar=artistKeys(t).some(a=>likedArtists.has(a));
      const adaptive=feedbackFit(t,feedback,byId);
      const reason=[key(user)==='any'?'Không giới hạn thể loại':exact?'Khớp nhãn thể loại đã chọn':p>=60?'Thể loại gần (bạn đã cho phép mở rộng)':'Thể loại khác (bạn đã cho phép mở rộng)',
        'Điểm mục tiêu theo nhãn '+Math.round(g)+'/100',
        incomplete?'Thiếu Valence (sắc thái cảm xúc); chỉ tham khảo':q===0?'Nhãn độ tin cậy thấp, cần tự nghe kiểm tra':'Nhãn lịch sử, chưa xác minh độc lập',
        familiar?'Có nghệ sĩ từng được lưu yêu thích':null,
        adaptive>0.5?'Ưu tiên theo phản hồi hợp gu trong phiên này':null].filter(Boolean).join('. ')+'.';
      items.push({...r,score,goalFit:g,preference:p,scoreBreakdown:{stateFit:r.stateFit,goalFit:g,preferenceFit:p,weights:{...W}},reason,
        discovery:{exact,quality:q,familiar,adaptive,incomplete,focusDescriptor:goal==='FOCUS'&&focusDescriptor(t)},method:'free_discovery_v28'});
    }
    items.sort((a,b)=>Number(b.discovery.exact)-Number(a.discovery.exact)||Number(b.discovery.quality>0)-Number(a.discovery.quality>0)||b.score-a.score||b.discovery.quality-a.discovery.quality||String(a.sound.id).localeCompare(String(b.sound.id),'en',{numeric:true}));
    stats.eligible=items.length;
    return {version:VERSION,goal,stats,items};
  }
  function select(items,{seenIds=[],seenKeys=[],retained=[],limit=5}={}){
    const chosen=[...retained],seen=new Set([...seenIds,...retained.map(r=>r.sound.id)]),tracks=new Set([...seenKeys,...retained.map(r=>identity(r.sound))]),artists=new Map();
    for(const x of retained)for(const a of artistKeys(x.sound))artists.set(a,(artists.get(a)||0)+1);
    const pool=items.filter(r=>!seen.has(r.sound.id)&&!tracks.has(identity(r.sound)));
    while(chosen.length<limit){
      const allowed=pool.filter(r=>!seen.has(r.sound.id)&&!tracks.has(identity(r.sound))&&artistKeys(r.sound).every(a=>(artists.get(a)||0)<2));
      if(!allowed.length)break;
      const best=allowed[0];
      // Only diversify among similarly scored candidates in the same preference/evidence tier.
      const near=allowed.filter(r=>r.discovery.exact===best.discovery.exact&&Boolean(r.discovery.quality)===Boolean(best.discovery.quality)&&r.score>=best.score-3);
      const priority=r=>3*Number(artistKeys(r.sound).every(a=>!artists.has(a)))+Number(r.discovery.familiar)+Number(r.discovery.focusDescriptor)+r.discovery.adaptive;
      near.sort((a,b)=>priority(b)-priority(a)||b.score-a.score||String(a.sound.id).localeCompare(String(b.sound.id),'en',{numeric:true}));
      const pick=near[0]||best;
      chosen.push(pick);seen.add(pick.sound.id);tracks.add(identity(pick.sound));
      for(const a of artistKeys(pick.sound))artists.set(a,(artists.get(a)||0)+1);
    }
    return chosen;
  }
  // Preserve eligible displayed items on filter change or single-song rejection.
  // Re-rank only fresh candidates; a rejected or no-longer-eligible item cannot survive.
  function planBatch(items,{current=[],seenIds=[],seenKeys=[],trigger='initial',limit=5}={}){
    if(trigger==='reference_expand'){
      const exact=planBatch(items.filter(r=>r.discovery.exact),{current,seenIds,seenKeys,trigger:'filter_change',limit});
      return planBatch(items,{current:[...exact.items,...current],seenIds,seenKeys,trigger:'filter_change',limit});
    }
    const eligible=new Map(items.map(r=>[r.sound.id,r]));
    const retained=[];
    if(['filter_change','feedback_skip','initial'].includes(trigger)){
      const used=new Set(),keys=new Set(),artists=new Map();
      for(const old of current){
        const r=eligible.get(old.sound.id);if(!r||used.has(r.sound.id)||keys.has(identity(r.sound))||artistKeys(r.sound).some(a=>(artists.get(a)||0)>=2)||retained.length>=limit)continue;
        retained.push(r);used.add(r.sound.id);keys.add(identity(r.sound));
        for(const a of artistKeys(r.sound))artists.set(a,(artists.get(a)||0)+1);
      }
    }
    let next=select(items,{seenIds,seenKeys,retained,limit});
    if(trigger==='refresh'&&!next.length)return planBatch(items,{current,seenIds,seenKeys,trigger:'filter_change',limit});
    const seen=[...seenIds,...next.map(r=>r.sound.id)],keys=[...seenKeys,...next.map(r=>identity(r.sound))];
    const hasFresh=select(items,{seenIds:seen,seenKeys:keys,limit:1}).length>0;
    return {items:next,hasFresh,exhausted:!hasFresh&&items.length>0};
  }
  // Reset goal-specific exclusions on a new check-in, but retain explicit taste
  // feedback for the lifetime of this page. No persistence or server telemetry.
  function tasteExclusions(feedback,sounds){
    const byId=new Map(sounds.map(s=>[s.id,s])),ids=new Set(),keys=new Set();
    for(const vote of feedback){
      if(vote.vote!=='dislike'||!byId.has(vote.id))continue;
      ids.add(vote.id);keys.add(identity(byId.get(vote.id)));
    }
    return {ids,keys};
  }
  function undoRejection(snapshot,ranked,current){
    const target=ranked.find(r=>r.sound.id===snapshot.id);
    if(!target)return {target:null,current};
    return {target,current:[target,...current.filter(r=>r.sound.id!==snapshot.id&&identity(r.sound)!==identity(target.sound))].slice(0,5)};
  }
  function rejectionVote(previous,id,taste){
    return taste?{id,vote:'dislike'}:previous||null;
  }

  // Pinned audit: data/v3/feature_completion_1516.csv blob a4910ce5f240b40417c273b0786e97076e8b7085
  // Hold contradictory identity or Valence/energy/tempo observations from free reference only.
  const REFERENCE_REVIEW_HOLD=new Set(["S358","S372","S384","S442","S449","S452","S454","S458","S465","S474","S476","S478","S489","S491","S494","S500","S502","S504","S509","S511","S514","S517","S518","S521","S523","S527","S528","S529","S531","S534","S535","S541","S542","S553","S570","S574","S581","S582","S583","S597","S598","S599","S600","S662","S666","S667","S671","S673","S675","S676","S681","S682","S683","S688","S693","S696","S701","S702","S706","S712","S721","S722","S723","S724","S727","S734","S737","S739","S743","S748","S749","S750","S751","S758","S767","S770","S773","S774","S775","S777","S792","S793","S796","S805","S806","S808","S809","S813","S818","S821","S823","S833","S840","S845","S847","S855","S856","S860","S863","S865","S871","S873","S874","S875","S876","S877","S878","S891","S894","S896","S902","S903","S909","S910","S911","S916","S924","S933","S935","S942","S952","S956","S958","S959","S962","S969","S971","S974","S976","S977","S978","S991","S994","S998","S1002","S1003","S1005","S1007","S1010","S1012","S1018","S1019","S1020","S1026","S1027","S1029","S1040"]);
  // Source ID agreement is internal provenance, NOT verified accuracy or full playback.
  function referenceEvidence(track,sourcesFor){
    if(REFERENCE_REVIEW_HOLD.has(track.id)||typeof sourcesFor!=='function'||!Number.isFinite(track.valence)||track.valence<0||track.valence>1)return false;
    const parts=String(track.source||'').split(';');
    if(!['VietnamMusicData','SpotifyMusicCSV','SpotifyTracks2022'].includes(parts[0]))return false;
    const ids=parts.filter(p=>/^[A-Za-z0-9]{22}$/.test(p));
    return ids.length===1&&ids[0]===sourcesFor(track.id)?.spotify;
  }
  // Keep the strict pool intact. Only an explicit reference choice admits
  // low-confidence, internally linked dataset rows with a nonmissing valence.
  function rankForDiscovery(args){
    // catalogRank computes the same scores and pre-filter statistics for all
    // consent flags. Derive strict and reference tiers from one scored pass.
    const expanded=catalogRank({...args,allowLow:true,allowRelated:true});
    const strict={...expanded,items:expanded.items.filter(r=>r.discovery.quality>0&&(r.discovery.exact||args.allowRelated))};
    const references=expanded.items.filter(r=>!r.discovery.quality&&!r.discovery.incomplete&&referenceEvidence(r.sound,args.sourcesFor))
      .map(r=>({...r,discovery:{...r.discovery,reference:true},reason:r.reason+' Dữ liệu lịch sử có mã Spotify trùng nguồn phát đã lưu; chưa kiểm chứng độc lập.'}));
    const exactReferences=references.filter(r=>r.discovery.exact);
    const permitted=references.filter(r=>r.discovery.exact||args.allowRelated);
    // Exact genre stays ahead of out-of-genre tracks even after both opt-ins.
    // Within each genre tier, preserve strict-before-reference and score order.
    const combined=args.allowReference?[...strict.items,...permitted]:strict.items;
    const items=args.allowRelated&&args.allowReference?combined.filter(r=>r.discovery.exact).concat(combined.filter(r=>!r.discovery.exact)):combined;
    return {...strict,items,exactReferences,stats:{...strict.stats,eligible:items.length,referenceExact:exactReferences.length,referenceOther:references.length-exactReferences.length}};
  }
  function canOfferReference(result, current, {seenIds=[],seenKeys=[],limit=5}={}){
    const exact=current.filter(r=>r.discovery.exact);
    if(exact.length>=limit||!result.exactReferences.length)return false;
    const candidates=[...result.items.filter(r=>r.discovery.exact),...result.exactReferences];
    return planBatch(candidates,{current:exact,seenIds,seenKeys,trigger:'filter_change',limit})
      .items.some(r=>r.discovery.reference);
  }
  // Distinguish absence in the original pool from rejection/history exhaustion.
  function diagnoseEmpty(args,result,plan){
    if(plan.items.length)return plan.hasFresh?'results':'no_fresh';
    if(result.items.length)return 'history_exhausted';
    if((args.excludedIds?.length||args.excludedKeys?.length)&&rankForDiscovery({...args,excludedIds:[],excludedKeys:[]}).items.length)return 'feedback_exhausted';
    const s=result.stats;
    if(!s.goalCandidates)return 'goal_or_source_gap';
    if(!args.allowRelated&&!s.exactCandidates)return 'genre_gap';
    return 'confidence_gap';
  }

  // Offer an explicit change of genre only when a same-genre batch is empty.
  // This never changes the user's goal, existing confidence consent, or exclusions.
  function genreRecovery(args, batchOptions={}){
    if(args.allowRelated||key(args.user)==='any')return {available:false,count:0,requiresReference:false};
    const same=rankForDiscovery({...args,allowRelated:false});
    if(planBatch(same.items,batchOptions).items.length)return {available:false,count:0,requiresReference:false};
    const batchFor=allowReference=>{
      const expanded=rankForDiscovery({...args,allowRelated:true,allowReference});
      const off=expanded.items.filter(r=>!r.discovery.exact);
      return planBatch(off,{...batchOptions,current:[],trigger:'initial'}).items;
    };
    const batch=batchFor(Boolean(args.allowReference));
    if(batch.length)return {available:true,count:batch.length,requiresReference:false,includesReference:batch.some(r=>r.discovery.reference)};
    if(!args.allowReference){
      const provisional=batchFor(true);
      if(provisional.length)return {available:true,count:provisional.length,requiresReference:true,includesReference:true};
    }
    return {available:false,count:0,requiresReference:false};
  }
  global.HSDiscovery=Object.freeze({version:VERSION,weights:W,catalogRank,select,planBatch,identity,exactGenre,affinity,feedbackFit,tasteExclusions,undoRejection,rejectionVote,referenceEvidence,rankForDiscovery,canOfferReference,diagnoseEmpty,genreRecovery});
})(typeof window!=='undefined'?window:globalThis);
