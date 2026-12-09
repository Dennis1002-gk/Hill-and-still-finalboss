/* HILL AND STILL — free discovery V2.4. Independent of frozen A/B/C/D research. */
(function(global){
  'use strict';
  const VERSION='2.4.0-preview';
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
    return g===({rap:'hiphop',instrumental:'classical',nature:'ambient'}[p]||p);
  }
  function focusDescriptor(t){
    return /\bpiano\b|\binstrumental\b|\borchestral\b|\bsolo cello\b|\bsolo guitar\b|\brain\b|\bnature sounds\b/.test(ascii(t.subgenre));
  }
  function catalogRank({engine,sounds,activeIds,hasSource,user,allowRelated=false,allowLow=false,excludedIds=[],likedIds=[]}){
    if(!engine||!Array.isArray(sounds)||typeof hasSource!=='function')throw new TypeError('Missing catalog');
    const active=new Set(activeIds||[]),excluded=new Set(excludedIds),liked=new Set(likedIds);
    const normalized=engine.normalizeLibrary(sounds),likedArtists=new Set(normalized.filter(t=>liked.has(t.id)).flatMap(artistKeys));
    const goal=engine.userGoal(user),stress=Number(user.stress),energy=clamp(Number(user.energy)||3,1,5);
    const source=engine.recommendByCondition(sounds,user,'C');
    const stats={screened:source.length,missingSource:0,goalConflict:0,goalCandidates:0,exactCandidates:0,exactHigherConfidence:0,lowerConfidence:0,eligible:0};
    const items=[];
    for(const r of source){
      const t=r.sound;
      if(!active.has(t.id)||!hasSource(t.id)){stats.missingSource++;continue;}
      if(excluded.has(t.id))continue;
      let g=r.goalFit;
      if(goal==='MAINTAIN'){
        if(t.energy==null||Math.abs(t.energy-energy)>1||r.stateFit<75||!t.moodTag){stats.goalConflict++;continue;}
        g=r.stateFit;
      }else if(goal==='RELEASE'){
        if(t.goal!=='RELEASE'||g<75||(stress>=7&&(t.moodTag==='INTENSE'||t.energy>=4))){stats.goalConflict++;continue;}
      }else if(g<75){stats.goalConflict++;continue;}
      // Do not treat a positive goal label as measured evidence of listener benefit.
      if(!Number.isFinite(g)||!Number.isFinite(r.stateFit)||!Number.isFinite(r.preference)){stats.goalConflict++;continue;}
      const exact=exactGenre(t,user),q=quality(t);
      stats.goalCandidates++;
      if(exact){stats.exactCandidates++;if(q>0)stats.exactHigherConfidence++;}
      if(q===0)stats.lowerConfidence++;
      if(!exact&&!allowRelated||q===0&&!allowLow)continue;
      const p=key(user)==='any'?70:exact?100:Math.min(70,r.preference);
      const score=Math.round((W.state*r.stateFit+W.goal*g+W.preference*p)*10)/10;
      const familiar=artistKeys(t).some(a=>likedArtists.has(a));
      const reason=[key(user)==='any'?'Không giới hạn thể loại':exact?'Khớp nhãn thể loại đã chọn':p>=60?'Thể loại gần (bạn đã cho phép mở rộng)':'Thể loại khác (bạn đã cho phép mở rộng)',
        'Điểm mục tiêu theo nhãn '+Math.round(g)+'/100',
        q===0?'Nhãn độ tin cậy thấp, cần tự nghe kiểm tra':'Nhãn lịch sử, chưa xác minh độc lập',
        familiar?'Có nghệ sĩ từng được lưu yêu thích':null].filter(Boolean).join('. ')+'.';
      items.push({...r,score,goalFit:g,preference:p,scoreBreakdown:{stateFit:r.stateFit,goalFit:g,preferenceFit:p,weights:{...W}},reason,
        discovery:{exact,quality:q,familiar,focusDescriptor:goal==='FOCUS'&&focusDescriptor(t)},method:'free_discovery_v24'});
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
      const priority=r=>3*Number(artistKeys(r.sound).every(a=>!artists.has(a)))+Number(r.discovery.familiar)+Number(r.discovery.focusDescriptor);
      near.sort((a,b)=>priority(b)-priority(a)||b.score-a.score||String(a.sound.id).localeCompare(String(b.sound.id),'en',{numeric:true}));
      const pick=near[0]||best;
      chosen.push(pick);seen.add(pick.sound.id);tracks.add(identity(pick.sound));
      for(const a of artistKeys(pick.sound))artists.set(a,(artists.get(a)||0)+1);
    }
    return chosen;
  }
  global.HSDiscovery=Object.freeze({version:VERSION,weights:W,catalogRank,select,identity,exactGenre});
})(typeof window!=='undefined'?window:globalThis);
