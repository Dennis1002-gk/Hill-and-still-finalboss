(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollBehavior = () => reducedMotion.matches ? 'auto' : 'smooth';
  const views = Array.from(document.querySelectorAll('.main-view'));
  const navButtons = document.querySelectorAll('.nav-tab');
  const discoverSteps = document.querySelectorAll('.discover-flow .flow-step');
  const PROFILE_KEY = 'hs_mvp01_profile';
  const LIBRARY_KEY = 'hs_v2_personal_collection';
  // Remove only the discontinued V3 favorites profile on this origin.
  try { localStorage.removeItem('hs_v3_explicit_favorites'); } catch (_) {}
  const state = {
    condition: null,
    user: null,
    pre: null,
    top: [],
    ranked: [],
    recommendationHistory: [],
    refreshCount: 0,
    restCompleted: false,
    exposureStartedAt: null,
    exposureCompletedAt: null,
    restInterval: null,
    restRemaining: 120,
    submitted: false,
    previewOnly: true,
    trialMode: false,
    trialVotes: new Map(),
    discoverySeen: new Set(),
    discoveryKeys: new Set(),
    discoveryExcluded: new Set(),
    discoveryExcludedKeys: new Set(),
    discoveryFeedback: new Map(),
    discoveryUndo: null,
    discoveryContext: '',
    allowReference: false,
    allowRelated: false
  };

  const genreLabels = {
    pop: 'Pop', ballad: 'Ballad', rap: 'Rap / Hip-hop', hiphop: 'Hip-hop', rock: 'Rock',
    electronic: 'Nhạc điện tử', instrumental: 'Nhạc không lời', classical: 'Nhạc cổ điển',
    nature: 'Âm thanh thiên nhiên', ambient: 'Nhạc nền', 'ambient / nature': 'Nhạc nền / Âm thanh thiên nhiên',
    country: 'Nhạc đồng quê', indie: 'Nhạc độc lập', jazz: 'Jazz', rnb: 'R&B / Soul',
    'r&b / soul': 'R&B / Soul', 'hip-hop': 'Hip-hop', 'pop / ballad': 'Pop / Ballad', other: 'Thể loại khác'
  };

  function displayGenre(sound) {
    const category = String(sound.category || '').toLowerCase();
    return genreLabels[sound.canonicalGenre] || genreLabels[category] || genreLabels[sound.genre] || 'Chưa phân loại';
  }

  function displayTempo(bpm) {
    return bpm == null ? 'Nhịp độ chưa rõ' : `${bpm} nhịp/phút`;
  }

  function displayEnergy(energy) {
    return energy == null ? 'Năng lượng chưa rõ' : `Năng lượng ${energy}/5`;
  }
  const safeRead = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; }
    catch (_) { return fallback; }
  };
  const safeWrite = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (_) { toast('Không thể lưu dữ liệu trên trình duyệt này.'); return false; }
  };
  const readFavorites = () => window.HSDiscoveryUI?.cleanFavorites(safeRead(LIBRARY_KEY, [])) || [];
  function syncFavoriteButtons(){
    const saved=new Set(readFavorites().map(s=>s.id));
    document.querySelectorAll('[data-hs-favorite]').forEach(button=>{
      const on=saved.has(button.dataset.hsFavorite);
      button.textContent=on?'♥ Đã lưu':'♡ Yêu thích';
      button.classList.toggle('saved',on);button.setAttribute('aria-pressed',String(on));
    });
  }
  const normalize = (value) => String(value ?? '').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim();
  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);

  function toast(message) {
    const el = $('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function showMain(name, focusHeading = false) {
    window.HSPlayback?.stop();
    if (name !== 'discover') stopRestTimer();
    const target = views.find((view) => view.dataset.view === name);
    views.forEach((view) => {
      view.classList.toggle('active', view === target);
    });
    navButtons.forEach((button) => {
      const active = button.dataset.tab === name;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    if (name === 'mymusic') {
      renderLibrary();
      renderListeningCatalog();
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    updateScrollProgress();
    if (focusHeading) target.querySelector('h1').focus({ preventScroll: true });
  }
  navButtons.forEach((button) => {
    button.addEventListener('click', () => showMain(button.dataset.tab));
  });
  document.querySelectorAll('[data-go]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      showMain(button.dataset.go, true);
      if (button.hash === '#hsUsage') {
        const usage = $('hsUsage');
        usage.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
        usage.focus({ preventScroll: true });
      }
    });
  });

  function setDiscoverStep(currentIndex) {
    discoverSteps.forEach((step, index) => {
      const active = index === currentIndex;
      step.classList.toggle('active', active);
      if (active) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
  }

  document.querySelectorAll('[data-show-research]').forEach((button) => {
    button.addEventListener('click', () => {
      window.HSPlayback?.stop();
      if (state.pre && ['A','B','C'].includes(state.condition) && !state.restCompleted) {
        state.restCompleted = true;
        state.exposureCompletedAt = new Date().toISOString();
        hide($('refreshPlaylist'));
        if(discoveryActive()){hide($('referenceOffer'));hide($('restrictDiscovery'));hide($('discoveryOptions'));}
        $('playlist').querySelectorAll('[data-hs-feedback]').forEach(b=>b.disabled=true);
        show($('d-research'));
        setDiscoverStep(2);
        syncProductFeedback();
      }
      if (state.restCompleted) {
        $('experienceReviewHeading').focus({ preventScroll: true });
        $('d-research').scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      }
    });
  });

  function getUser() {
    return {
      stress: Number($('stress').value),
      energy: Number($('energy').value),
      mood: $('mood').value,
      goal: $('goal').value,
      genre: $('genre').value
    };
  }
  $('stress').addEventListener('input', (e) => $('stressOut').textContent = `${e.target.value}/10`);
  $('energy').addEventListener('input', (e) => $('energyOut').textContent = `${e.target.value}/5`);
  $('postStress').addEventListener('input', (e) => $('postStressOut').textContent = `${e.target.value}/10`);
  $('postEnergy').addEventListener('input', (e) => $('postEnergyOut').textContent = `${e.target.value}/5`);

  function coverPath(sound) {
    const map = {
      pop: 'cover-ballad.svg', ballad: 'cover-ballad.svg', rap: 'cover-rap.svg',
      rock: 'cover-rock.svg', electronic: 'cover-electronic.svg',
      instrumental: 'cover-instrumental.svg', nature: 'cover-nature.svg', other: 'cover-nature.svg'
    };
    return `assets/${map[sound.genre] || 'cover-nature.svg'}`;
  }

  let pendingResultsReveal;
  function renderTop(items) {
    if(discoveryActive())window.HSPlayback?.retainFor($('discoveryPlayer'),items.map(r=>(r.sound||r).id));else window.HSPlayback?.stop();
    const host = $('playlist');
    pendingResultsReveal?.disconnect();
    host.classList.remove('is-revealing');
    host.replaceChildren();
    if (!items.length) {
      if (!discoveryActive()) host.textContent = 'Chưa có bài phù hợp. Bạn có thể đổi lựa chọn.';
      return;
    }
    const favorites = readFavorites();
    const discovery = discoveryActive();
    items.forEach((item, index) => {
      const sound = item.sound || item;
      const card = document.createElement('article');
      card.className = 'catalog-track';
      card.style.setProperty('--result-order', index);
      const rank = document.createElement('div');
      rank.className = 'track-no';
      rank.textContent = String(index + 1).padStart(2, '0');
      const info = document.createElement('div');
      info.className = 'track-info';
      const title = document.createElement('strong');
      title.textContent = sound.title || 'Chưa có tên bài hát';
      const artist = document.createElement('small');
      artist.className = 'artist';
      artist.textContent = sound.artist || 'Nghệ sĩ chưa cập nhật';
      info.append(title, artist);
      const actions = document.createElement('div');
      actions.className = 'track-actions';
      const save = document.createElement('button');
      save.type = 'button';
      const alreadySaved = favorites.some((x) => x.id === sound.id);
      save.className = alreadySaved ? 'saved' : '';
      save.dataset.hsFavorite=sound.id;save.setAttribute('aria-pressed',String(alreadySaved));
      save.textContent = alreadySaved ? '♥ Đã lưu' : '♡ Yêu thích';
      save.addEventListener('click', () => saveFavorite(sound, save));
      actions.append(makeListenButton(sound, card), save);
      if (discovery) {
        const like = document.createElement('button');
        like.type='button';like.dataset.hsFeedback='1'; like.textContent=state.discoveryFeedback.get(sound.id)?.vote==='like'?'✓ Hợp gu':'Hợp gu';
        like.setAttribute('aria-pressed',String(state.discoveryFeedback.get(sound.id)?.vote==='like'));
        like.addEventListener('click',()=>{
          if (state.restCompleted) return;
          if(state.discoveryFeedback.get(sound.id)?.vote==='like'){state.discoveryFeedback.delete(sound.id);like.textContent='Hợp gu';like.setAttribute('aria-pressed','false');}
          else {state.discoveryFeedback.set(sound.id,{id:sound.id,vote:'like'});like.textContent='✓ Hợp gu';like.setAttribute('aria-pressed','true');toast('Các bài tiếp theo sẽ ưu tiên thêm nhạc cùng gu trong phiên này.');}
        });
        const skip = document.createElement('button'); skip.type='button';skip.dataset.hsFeedback='1'; skip.textContent='Không hợp gu'; skip.addEventListener('click',()=>rejectDiscovery(sound.id,true));
        const mismatch=document.createElement('button'); mismatch.type='button';mismatch.dataset.hsFeedback='1'; mismatch.textContent='Không hợp mục tiêu'; mismatch.addEventListener('click',()=>rejectDiscovery(sound.id,false));
        actions.append(like,skip,mismatch);
      } else if (state.trialMode) {
        const votes = state.trialVotes.get(sound.id) || new Set();
        for (const [id, label] of [['like', 'Hợp gu'], ['dislike', 'Không hợp gu'], ['mismatch', 'Không hợp mục tiêu']]) {
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.hsFeedback = id;
          button.textContent = label;
          button.setAttribute('aria-pressed', String(votes.has(id)));
          button.setAttribute('aria-pressed', String(votes.has(id)));
          button.addEventListener('click', () => {
            if (state.restCompleted) return;
            const opposite = {like: 'dislike', dislike: 'like'}[id];
            if (votes.has(id)) votes.delete(id);
            else {
              votes.add(id);
              if (opposite) votes.delete(opposite);
            }
            state.trialVotes.set(sound.id, votes);
            for (const item of actions.querySelectorAll('[data-hs-feedback]')) {
              item.setAttribute('aria-pressed', String(votes.has(item.dataset.hsFeedback)));
            }
          });
          actions.append(button);
        }
      }
      card.append(rank, info, actions);
      host.append(card);
    });
    if (!reducedMotion.matches && 'IntersectionObserver' in window) {
      const reveal = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting || pendingResultsReveal !== reveal) return;
        host.classList.add('is-revealing');
        reveal.disconnect();
        pendingResultsReveal = undefined;
      });
      pendingResultsReveal = reveal;
      reveal.observe(host.firstElementChild);
    }
  }

  function saveFavorite(sound, button) {
    const list=readFavorites();
    const remove=list.some(x=>x.id===sound.id);
    const song={id:sound.id,title:sound.title||'',artist:sound.artist||'',genre:sound.genre,
      category:sound.category,bpm:sound.bpm,energy:sound.energy,mood:sound.mood,addedAt:new Date().toISOString()};
    if(!safeWrite(LIBRARY_KEY,window.HSDiscoveryUI.changeFavorites(list,song,remove)))return;
    // The free discovery layer reads explicit favorites directly; do not
    // create a second, contradictory stored preference profile.
    syncFavoriteButtons();renderLibrary();
    button.classList.toggle('save-confirmed', !remove);
    toast(remove?'Đã bỏ bài khỏi bộ sưu tập.':'Đã lưu bài hát vào bộ sưu tập trên thiết bị này.');
  }

  function makeListenButton(sound, card, playerMount = null) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'listen-button'; button.textContent = 'Nghe nhạc';
    button.addEventListener('click', () => {
      if (state.condition === 'D' && !state.restCompleted) { toast('Điều kiện D yêu cầu nghỉ yên tĩnh.'); return; }
      if (!window.HSPlayback) { toast('Chưa tải được trình phát.'); return; }
      const mount = playerMount ?? (discoveryActive() && $('playlist').contains(card) ? $('discoveryPlayer') : null);
      window.HSPlayback.open(sound, card, mount);
    });
    return button;
  }

  const listeningPageSize = 24;
  let listeningPage = 0;
  const listeningCatalog = window.HS_LISTENING_CATALOG || [];
  let listeningSearchIndex;
  let listeningQuery = '';
  let listeningMatches = listeningCatalog;

  function renderListeningCatalog() {
    const host = $('listeningTracks');
    const query = normalize($('listeningSearch').value);
    if (query !== listeningQuery) {
      listeningQuery = query;
      listeningMatches = listeningCatalog;
      if (query) {
        listeningSearchIndex ??= listeningCatalog.map(([, title, artist, edition]) =>
          normalize([title, artist, edition].filter(Boolean).join(' ')));
        const terms = query.split(' ');
        listeningMatches = listeningCatalog.filter((_, index) =>
          terms.every(term => listeningSearchIndex[index].includes(term)));
      }
    }
    const matches = listeningMatches;
    const offset = listeningPage * listeningPageSize;
    const pageCount = Math.ceil(matches.length / listeningPageSize);
    $('listeningCount').textContent = pageCount
      ? `${matches.length} bài · Trang ${listeningPage + 1}/${pageCount}`
      : 'Không tìm thấy bài hát.';
    $('listeningPrev').disabled = listeningPage === 0;
    $('listeningNext').disabled = listeningPage + 1 >= pageCount;

    const mount = $('listeningPlayer');
    const visible = matches.slice(offset, offset + listeningPageSize);
    if (mount.querySelector('.hs-playback')) window.HSPlayback?.retainFor(mount, visible.map(([id]) => id));
    const cards = visible.map(([id, trackTitle, trackArtist, trackEdition]) => {
      const track = { id, title: trackTitle, artist: trackArtist, edition: trackEdition };
      const card = document.createElement('article');
      card.className = 'catalog-track listening-track';
      const details = document.createElement('div');
      details.className = 'track-info';
      const title = document.createElement('strong');
      title.textContent = track.title;
      const artist = document.createElement('div');
      artist.className = 'artist';
      artist.textContent = track.artist;
      details.append(title, artist);
      if (track.edition) {
        const edition = document.createElement('small');
        edition.className = 'artist';
        edition.textContent = track.edition;
        details.append(edition);
      }
      const actions = document.createElement('div');
      actions.className = 'track-actions';
      const button = makeListenButton(track, card, mount);
      const sources = window.HSPlayback?.sourcesFor(track.id);
      if (!sources?.youtube && !sources?.spotify) {
        button.classList.remove('listen-button');
        button.textContent = 'Tìm nguồn nghe';
      }
      actions.append(button);
      card.append(details, actions);
      return card;
    });
    host.replaceChildren(...cards);
  }

  $('listeningSearch').addEventListener('input', () => {
    listeningPage = 0;
    renderListeningCatalog();
  });
  $('listeningPrev').addEventListener('click', () => {
    if (listeningPage === 0) return;
    listeningPage -= 1;
    renderListeningCatalog();
    $('listeningCount').scrollIntoView({block: 'nearest'});
  });
  $('listeningNext').addEventListener('click', () => {
    listeningPage += 1;
    renderListeningCatalog();
    $('listeningCount').scrollIntoView({block: 'nearest'});
  });

  function renderLibrary() {
    const host = $('myLibrary');
    if (!host) return;
    const query = normalize($('myLibrarySearch')?.value || '');
    const all = readFavorites();
    const items = all.filter((song) => !query || normalize(`${song.title} ${song.artist}`).includes(query));
    $('myMusicCount').textContent = `${all.length} bài yêu thích`;
    const mount = $('libraryPlayer');
    if (mount.querySelector('.hs-playback')) window.HSPlayback?.retainFor(mount, items.map(song => song.id));
    host.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('p');
      empty.className = 'empty-library';
      empty.textContent = all.length ? 'Không tìm thấy bài hát phù hợp.' : 'Bạn chưa lưu bài hát nào. Bạn có thể lưu bài hát từ danh sách gợi ý.';
      host.append(empty);
      return;
    }
    items.forEach((song, index) => {
      const card = document.createElement('article');
      card.className = 'catalog-track';
      const rank = document.createElement('div');
      rank.className = 'track-no';
      rank.textContent = '♪';
      const info = document.createElement('div');
      info.className = 'track-info';
      const title = document.createElement('strong');
      title.textContent = song.title || 'Chưa có tên';
      const artist = document.createElement('small');
      artist.className = 'artist';
      artist.textContent = song.artist || 'Nghệ sĩ chưa cập nhật';
      const meta = document.createElement('div');
      meta.className = 'track-meta';
      [displayGenre(song), displayTempo(song.bpm), displayEnergy(song.energy)].forEach((value) => {
        const tag = document.createElement('span'); tag.textContent = value; meta.append(tag);
      });
      info.append(title, artist, meta);
      const actions = document.createElement('div');
      actions.className = 'track-actions';
      const remove = document.createElement('button');
      remove.type = 'button'; remove.textContent = 'Bỏ yêu thích';
      remove.addEventListener('click', () => {
        const next = window.HSDiscoveryUI.changeFavorites(readFavorites(),song,true);
        if(!safeWrite(LIBRARY_KEY,next))return;
        syncFavoriteButtons();renderLibrary();toast('Đã bỏ bài hát khỏi bộ sưu tập.');
      });
      actions.append(makeListenButton(song, card, mount), remove); card.append(rank, info, actions); host.append(card);
    });
  }
  $('myLibrarySearch').addEventListener('input', renderLibrary);

  function show(el) { el.classList.remove('hidden'); }
  function hide(el) { el.classList.add('hidden'); }

  function snapshotRecommendations(items, trigger) {
    return {
      trigger,
      captured_at: new Date().toISOString(),
      items: items.map((item, index) => {
        const sound = item.sound || item;
        return {
          rank: index + 1,
          id: sound.id || null,
          title: sound.title || '',
          artist: sound.artist || '',
          genre: sound.canonicalGenre || sound.genre || null,
          subgenre: sound.subgenre || null,
          energy: sound.energy ?? null,
          mood: sound.moodTag || null,
          goal: sound.goal || null,
          score: Number.isFinite(item.score) ? item.score : null,
          score_breakdown: item.scoreBreakdown || null
        };
      })
    };
  }

  function discoveryActive() { return state.previewOnly && !state.trialMode && state.condition === 'C'; }
  function discoveryRemember(items) {
    for (const r of items) { state.discoverySeen.add(r.sound.id); state.discoveryKeys.add(window.HSDiscovery.identity(r.sound)); }
  }
  function discoveryArgs() {
    return {
      engine: window.HSRecommender, sounds: window.SOUNDS,
      activeIds: (window.HS_LISTENING_CATALOG || []).map(row => row[0]),
      hasSource: id => { const p = window.HSPlayback?.sourcesFor(id) || {}; return !!(p.youtube || p.spotify); },
      user: state.user,
      allowReference: state.allowReference,
      allowRelated: state.allowRelated,
      sourcesFor: id => window.HSPlayback?.sourcesFor(id),
      excludedIds: [...state.discoveryExcluded], excludedKeys: [...state.discoveryExcludedKeys], feedback: [...state.discoveryFeedback.values()], likedIds: readFavorites().map(x => x.id)
    };
  }
  function discoveryRank(args = discoveryArgs()) {
    const result = window.HSDiscovery.rankForDiscovery(args);
    state.ranked = result.items;
    return result;
  }
  function updateDiscoveryControls(plan) {
    const canUndo = !!state.discoveryUndo && !state.restCompleted;
    const canRestart = plan.exhausted && !state.restCompleted;
    (canRestart ? show : hide)($('restartDiscovery'));
    (canUndo ? show : hide)($('undoDiscovery'));
    (canUndo || canRestart ? show : hide)($('discoveryOptions'));
    (plan.hasFresh ? show : hide)($('refreshPlaylist'));
    $('finishExplore').disabled = false;
  }
  function discoveryNext(trigger, retained = state.top) {
    let args = discoveryArgs();
    let result = window.HSDiscovery.rankForDiscovery(args);
    const batchOptions = { current: retained, seenIds: [...state.discoverySeen], seenKeys: [...state.discoveryKeys], trigger };
    let plan = window.HSDiscovery.planBatch(result.items, batchOptions);
    if (trigger === 'initial' && !plan.items.length) {
      // A single request tries same-genre references before allowing other genres.
      const modes = [];
      if (!args.allowReference) modes.push({ allowReference: true, allowRelated: args.allowRelated });
      if (!args.allowRelated && args.user.genre !== 'any') modes.push({ allowReference: true, allowRelated: true });
      for (const mode of modes) {
        const candidateArgs = { ...args, ...mode };
        const ranked = window.HSDiscovery.rankForDiscovery(candidateArgs);
        const candidatePlan = window.HSDiscovery.planBatch(ranked.items, batchOptions);
        if (!candidatePlan.items.length) continue;
        args = candidateArgs;
        result = ranked;
        plan = candidatePlan;
        state.allowReference = args.allowReference;
        state.allowRelated = args.allowRelated;
        break;
      }
    }
    state.ranked = result.items;
    const next=plan.items;
    const same=next.length===state.top.length&&next.every((r,i)=>r.sound.id===state.top[i].sound.id);
    state.top=next;discoveryRemember(next);
    state.recommendationHistory.push(snapshotRecommendations(next,trigger));
    // Avoid stopping active playback when a filter change keeps the entire batch.
    if(!same||trigger==='initial'||trigger==='restart'||trigger==='feedback_skip')renderTop(next);
    const error = $('discoveryError');
    const checkin = $('d-checkin');
    const offer = $('referenceOffer');
    const recovery = $('emptyDiscoveryActions');
    const diagnosis = window.HSDiscovery.diagnoseEmpty(args, result, plan);
    const canUndo = !next.length && !!state.discoveryUndo && !state.restCompleted;
    const canReplay = diagnosis === 'history_exhausted';
    const showOffer = next.length && !state.allowReference && window.HSDiscovery.canOfferReference(result, next, {
      seenIds: [...state.discoverySeen], seenKeys: [...state.discoveryKeys]
    });
    const restrict = $('restrictDiscovery');
    const canRestrict = next.length && (state.allowRelated || state.allowReference) && !state.restCompleted;
    (canUndo ? show : hide)($('undoEmptyDiscovery'));
    (canReplay ? show : hide)($('replayEmptyDiscovery'));
    (canUndo || canReplay ? show : hide)(recovery);
    $('referenceNote').textContent = state.allowRelated
      ? 'Ưu tiên bài khớp thể loại. Các bài tham khảo có dữ liệu cảm xúc độ tin cậy thấp.'
      : 'Các bài tham khảo khớp bộ lọc thể loại và có dữ liệu cảm xúc độ tin cậy thấp.';
    (showOffer ? show : hide)(offer);
    (canRestrict ? show : hide)(restrict);
    if (!next.length) {
      hide($('d-top5'));
      checkin.classList.remove('completed');
      setDiscoverStep(0);
      if (checkin.closest('.main-view.active')) {
        checkin.focus({ preventScroll: true });
        checkin.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      }
      const messages = {
        feedback_exhausted: 'Không còn bài sau các lượt bỏ qua.',
        history_exhausted: 'Bạn đã xem hết bài theo lựa chọn này.',
        confidence_gap: 'Hãy bấm Xem gợi ý để thử lại hoặc chọn mục tiêu khác.',
        genre_gap: 'Hãy bấm Xem gợi ý để thử lại hoặc chọn thể loại khác.',
        goal_or_source_gap: 'Chưa có bài có nguồn phát phù hợp với mục tiêu này.'
      };
      error.textContent = messages[diagnosis] || 'Không có bài phù hợp với lựa chọn này.';
      return false;
    }
    error.textContent = '';
    updateDiscoveryControls(plan);
    state.exposureStartedAt ??= new Date().toISOString();
    show($('d-top5'));
    setDiscoverStep(1);
    return true;
  }
  function rejectDiscovery(id, taste = false) {
    if (!discoveryActive() || state.restCompleted) return;
    const target=state.top.find(x=>x.sound.id===id);
    if (!target) return;
    state.discoveryUndo={id,key:window.HSDiscovery.identity(target.sound),previous:state.discoveryFeedback.get(id)||null};
    state.discoveryExcluded.add(id);
    state.discoveryExcludedKeys.add(window.HSDiscovery.identity(target.sound));
    const vote=window.HSDiscovery.rejectionVote(state.discoveryFeedback.get(id),id,taste);
    if(taste&&vote){state.discoveryFeedback.delete(id);state.discoveryFeedback.set(id,vote);}
    const retained = state.top.filter(x => x.sound.id !== id);
    if (!discoveryNext('feedback_skip', retained)) return;
    toast(taste?'Đã bỏ bài và điều chỉnh gợi ý theo gu của bạn.':'Đã bỏ bài khỏi phiên này. Không dùng phản hồi này để suy ra sở thích.');
  }
  $('undoDiscovery').addEventListener('click',()=>{
    if(!discoveryActive()||state.restCompleted||!state.discoveryUndo)return;
    const last=state.discoveryUndo;state.discoveryUndo=null;
    state.discoveryExcluded.delete(last.id);state.discoveryExcludedKeys.delete(last.key);
    if(last.previous)state.discoveryFeedback.set(last.id,last.previous);else state.discoveryFeedback.delete(last.id);
    state.discoverySeen.delete(last.id);state.discoveryKeys.delete(last.key);
    const result=discoveryRank();
    const restored=window.HSDiscovery.undoRejection(last,result.items,state.top);
    if (!discoveryNext('feedback_skip', restored.current)) return;
    toast(restored.target?'Đã hoàn tác bỏ bài.':'Đã hoàn tác. Bài sẽ xuất hiện lại nếu phù hợp bộ lọc.');
  });
  function applyDiscoveryExpansion() {
    if (!discoveryActive() || state.restCompleted) return;
    const previous = state.allowReference;
    state.allowReference = true;
    try {
      if (!discoveryNext('reference_expand')) return;
      const results = $('d-top5');
      results.focus({ preventScroll: true });
      results.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    } catch (error) {
      state.allowReference = previous;
      console.warn('[HILL AND STILL] Không thể mở thêm gợi ý:', error);
      toast('Không thể mở thêm gợi ý. Vui lòng thử lại.');
    }
  }
  $('showReferences').addEventListener('click', () => {
    if (!$('referenceOffer').classList.contains('hidden')) applyDiscoveryExpansion();
  });
  $('restrictDiscovery').addEventListener('click', () => {
    if (!discoveryActive() || state.restCompleted || (!state.allowRelated && !state.allowReference)) return;
    for (const item of state.top) {
      if (item.discovery.exact && !item.discovery.reference) continue;
      state.discoverySeen.delete(item.sound.id);
      state.discoveryKeys.delete(window.HSDiscovery.identity(item.sound));
    }
    state.allowRelated = false;
    state.allowReference = false;
    if (discoveryNext('filter_change')) $('d-top5').focus({ preventScroll: true });
  });
  $('undoEmptyDiscovery').addEventListener('click', () => $('undoDiscovery').click());
  $('replayEmptyDiscovery').addEventListener('click', () => $('restartDiscovery').click());
  $('restartDiscovery').addEventListener('click', () => {
    if (!discoveryActive() || state.restCompleted) return;
    state.discoverySeen.clear(); state.discoveryKeys.clear(); discoveryNext('restart');
  });

  // Refresh policy V2: preserve relevance before novelty.
  function refreshEligible(ranked, condition) {
    const valid = ranked.filter(item => Number.isFinite(item.score));
    if (condition === 'B') {
      const best = Math.max(0, ...valid.map(item => item.score));
      return best >= 70 ? valid.filter(item => item.score === best) : [];
    }
    const best = Math.max(0, ...valid.map(item => item.score));
    return valid.filter(item => item.score >= Math.max(75, best - 18));
  }

  function freshTrialSuggestions() {
    const shown = new Set(state.recommendationHistory.flatMap(batch => batch.items.map(item => item.id)));
    return refreshEligible(state.ranked, state.condition).filter(item => !shown.has(item.sound.id));
  }

  function updateTrialRefresh() {
    (['B', 'C'].includes(state.condition) && freshTrialSuggestions().length ? show : hide)($('refreshPlaylist'));
  }

  function refreshRecommendations() {
    if (discoveryActive() && !state.submitted && !state.restCompleted) { discoveryNext('refresh'); return; }
    if (!['B', 'C'].includes(state.condition) || !state.ranked.length || state.submitted || state.restCompleted) return;
    const next = freshTrialSuggestions().slice(0, 5);
    if (!next.length) { toast('Không còn gợi ý đạt ngưỡng phù hợp.'); return; }
    state.top = next;
    state.refreshCount += 1;
    state.recommendationHistory.push(snapshotRecommendations(state.top, 'refresh'));
    renderTop(state.top);
    $('d-top5').scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    updateTrialRefresh();
    toast('Đã cập nhật gợi ý phù hợp.');
  }

  function createPlaylist() {
    const required=['mood','goal','genre','researchCondition'].map($);
    const missing=required.find(field=>!field.value);
    for(const field of required){field.setAttribute('aria-invalid',String(!field.value));field.style.outline=field.value?'':'2px solid #e9a15c';}
    if(missing){$('discoveryError').textContent='Vui lòng chọn đầy đủ các mục bắt buộc.';missing.focus({preventScroll:true});missing.scrollIntoView({behavior:scrollBehavior(),block:'center'});return;}
    window.HSPlayback?.stop();
    const condition = $('researchCondition').value;
    if (!['A', 'B', 'C', 'D'].includes(condition)) {
      $('discoveryError').textContent = 'Hãy chọn nhóm A, B, C hoặc D.';
      $('researchCondition').focus();
      return;
    }
    if (!window.HSRecommender || !window.HSDiscovery || !window.HSDiscoveryUI || !Array.isArray(window.SOUNDS)) {
      toast('Không tải được thư viện nhạc hoặc thuật toán. Hãy tải lại trang.');
      return;
    }
    const button = $('makePlaylist');
    const buttonLabel = button.textContent;
    button.disabled = true;
    button.textContent = 'Đang chuẩn bị…';
    button.setAttribute('aria-busy', 'true');
    $('discoveryError').textContent = '';
    hide($('emptyDiscoveryActions'));
    hide($('referenceOffer'));
    hide($('restrictDiscovery'));
    try {
      renderPlaylistForCondition(condition, true);
    } catch (error) {
      console.warn('[HILL AND STILL] Không thể tạo gợi ý:', error);
      hide($('d-top5'));
      hide($('emptyDiscoveryActions'));
      hide($('referenceOffer'));
      $('d-checkin').classList.remove('completed');
      setDiscoverStep(0);
      $('discoveryError').textContent = 'Đã xảy ra lỗi khi tạo gợi ý. Vui lòng thử lại.';
    } finally {
      button.disabled = false;
      button.textContent = buttonLabel;
      button.removeAttribute('aria-busy');
    }
  }

  function renderPlaylistForCondition(condition, trialMode) {
    stopRestTimer(false);
    state.condition = condition;
    state.trialMode = trialMode;
    state.trialVotes.clear();
    state.user = getUser();
    const context = JSON.stringify({ condition, trialMode, ...state.user });
    if (context !== state.discoveryContext) {
      state.allowReference = false;
      state.allowRelated = false;
      state.discoverySeen.clear();state.discoveryKeys.clear();state.discoveryUndo=null;
      if(discoveryActive()){
        const blocked=window.HSDiscovery.tasteExclusions([...state.discoveryFeedback.values()],window.HSRecommender.normalizeLibrary(window.SOUNDS));
        state.discoveryExcluded=blocked.ids;state.discoveryExcludedKeys=blocked.keys;
      }else{state.discoveryExcluded.clear();state.discoveryExcludedKeys.clear();}
      state.top=[];state.discoveryContext=context;
    }
    hide($('discoveryOptions'));
    state.pre = { ...state.user, capturedAt: new Date().toISOString(), condition };
    state.submitted = false;
    state.restCompleted = false;
    state.exposureStartedAt = null;
    state.exposureCompletedAt = null;
    $('finishExplore').disabled = false;
    $('postStress').value = 5; $('postStressOut').textContent = '5/10';
    $('postEnergy').value = 3; $('postEnergyOut').textContent = '3/5';
    resetProductFeedback();

    hide($('d-top5')); hide($('d-rest')); hide($('d-research'));
    state.ranked = [];
    state.recommendationHistory = [];
    state.refreshCount = 0;
    hide($('refreshPlaylist'));
    if (condition === 'D') {
      state.top = [];
      $('restTimer').textContent = '00:00';
      $('restStatus').textContent = 'Có thể tiếp tục đánh giá ngay.';
      $('startRest').disabled = false;
      show($('d-rest'));
    } else {
      if (discoveryActive()) {
        if (!discoveryNext('initial')) return;
      } else {
      const ranked = window.HSRecommender.recommendByCondition(window.SOUNDS, state.user, condition);
      state.ranked = ranked;
      state.top = (condition === 'B' ? refreshEligible(ranked, condition) : ranked).slice(0, 5);
      state.recommendationHistory.push(snapshotRecommendations(state.top, 'initial'));
      renderTop(state.top);
      updateTrialRefresh();
      }
      show($('d-top5'));
      state.exposureStartedAt = new Date().toISOString();
    }
    $('d-checkin').classList.add('completed');
    setDiscoverStep(1);
    if (discoveryActive()) $('d-top5').focus({ preventScroll: true });
    (condition === 'D' ? $('d-rest') : $('d-top5')).scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  }

  for(const id of ['mood','goal','genre','researchCondition'])$(id).addEventListener('change',()=>{$(id).removeAttribute('aria-invalid');$(id).style.outline='';});
  $('makePlaylist').addEventListener('click', createPlaylist);
  $('researchCondition').addEventListener('change', (event) => {
    window.HSPlayback?.stop();
    stopRestTimer(false);
    state.pre = null;
    state.restCompleted = false;
    resetProductFeedback();
    for (const section of ['d-top5', 'd-rest', 'd-research', 'emptyDiscoveryActions']) hide($(section));
    $('discoveryError').textContent = '';
    $('d-checkin').classList.remove('completed');
    $('makePlaylist').textContent = event.target.value === 'D' ? 'Bắt đầu trải nghiệm' : 'Xem gợi ý';
    setDiscoverStep(0);
  });
  $('refreshPlaylist').addEventListener('click', refreshRecommendations);
  function stopRestTimer(resetUnfinished = true) {
    if (state.restInterval) clearInterval(state.restInterval);
    state.restInterval = null;
    if (resetUnfinished && state.condition === 'D' && !state.restCompleted) {
      state.exposureStartedAt = null;
      state.restRemaining = 120;
      $('restTimer').textContent = '02:00';
      $('startRest').disabled = false;
      $('restStatus').textContent = 'Bắt đầu lại khoảng nghỉ khi sẵn sàng.';
    }
  }
  function startExposure(){
    if(state.condition!=='D'||!state.pre)return;
    state.restCompleted=true;show($('d-research'));setDiscoverStep(2);syncProductFeedback();
    $('d-research').scrollIntoView({behavior:scrollBehavior(),block:'start'});
  }
  $('startRest').addEventListener('click', startExposure);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.restInterval) stopRestTimer();
  });

  const feedbackFields = ['goalAchievement','researchSatisfaction','reviewConfirm'].map($);
  let productFeedback;
  function syncProductFeedback(){
    $('submitResearch').disabled=!state.pre||!state.restCompleted||state.submitted||!!productFeedback?.pending;
  }
  function resetProductFeedback(){
    productFeedback=undefined;
    for(const field of feedbackFields)field.disabled=false;
    $('goalAchievement').value='';$('researchSatisfaction').value='';$('reviewConfirm').checked=false;
    $('submitResearch').textContent='Gửi dữ liệu';$('productFeedbackStatus').textContent='';
    syncProductFeedback();
  }
  async function sendProductFeedback(){
    if(!state.pre||!state.restCompleted||state.submitted||productFeedback?.pending)return;
    const [fit,satisfaction,confirmation]=feedbackFields;
    const missing=feedbackFields.find(f=>f===confirmation?!f.checked:!f.value);
    if(missing){missing.focus();missing.scrollIntoView({block:'center',behavior:scrollBehavior()});$('productFeedbackStatus').textContent='Vui lòng hoàn thành mục còn thiếu.';return;}
    const status=$('productFeedbackStatus');
    const pre=state.pre;
    const recommendations=state.top.map((item,i)=>{
      const sound=item.sound||item,v=state.trialVotes.get(sound.id)||new Set();
      return {track_id:String(sound.id),track_title:sound.title||'Chưa cập nhật',artist:sound.artist||'Chưa cập nhật',recommendation_rank:i+1,recommendation_score:Number.isFinite(item.score)?item.score:null,listened_seconds:0,playback_status:'not_listened',taste_feedback:v.has('like')?'fits':v.has('dislike')?'does_not_fit':null,goal_feedback:v.has('mismatch')?'does_not_fit':null,favorite:readFavorites().some(x=>x.id===sound.id)?true:null};
    });
    if(pre.condition!=='D'&&recommendations.length!==5){status.textContent='Cần đủ 5 bài gợi ý để gửi đánh giá.';return;}
    const attempt=productFeedback?.attempt||crypto.randomUUID();
    const feedback=productFeedback={attempt,pending:true};
    const common={attempt,consent:true,notice:'hs-consent-2026-12-07-v1'};
    async function request(body){const response=await fetch('/api/research-pilot',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});const data=await response.json();if(!response.ok)throw Error(data.error||'Không thể gửi');return data;}
    syncProductFeedback();status.textContent='Đang gửi đánh giá…';
    try{
      await request({...common,action:'prepare_shared'});
      await request({...common,action:'enroll_shared',guidedArm:pre.condition});
      const result=await request({...common,action:'finish_shared',protocol:'hs-pilot-2.3',arm:pre.condition,preStress:pre.stress,preEnergy:pre.energy,preMood:pre.mood,goal:pre.goal,preferredGenre:pre.genre,postStress:Number($('postStress').value),postEnergy:Number($('postEnergy').value),goalAchievement:Number(fit.value),satisfaction:Number(satisfaction.value),elapsedSeconds:0,exposure:'not_listened',interruptions:0,algorithm:'2.3.0',catalog:'fb41016-1040',recommendations});
      if(productFeedback!==feedback)return;
      if(!result.saved)throw Error('Chưa xác nhận');
      state.submitted=true;status.textContent='Đã gửi đánh giá. Biên nhận: '+result.receipt;
    }catch(e){if(productFeedback===feedback)status.textContent=e.message||'Chưa gửi được. Hãy thử lại.';}
    finally{feedback.pending=false;syncProductFeedback();}
  }

  feedbackFields.forEach(field => field.addEventListener('change', syncProductFeedback));
  $('submitResearch').addEventListener('click', sendProductFeedback);

  $('resetProfile').addEventListener('click', () => {
    if (!confirm('Đặt lại hồ sơ gợi ý và các tín hiệu yêu thích trên thiết bị này?')) return;
    try {localStorage.removeItem(PROFILE_KEY);localStorage.removeItem(LIBRARY_KEY);}
    catch(_){toast('Không thể xóa toàn bộ dữ liệu đã lưu trên trình duyệt này.');return;}
    state.discoverySeen.clear(); state.discoveryKeys.clear(); state.discoveryExcluded.clear(); state.discoveryExcludedKeys.clear(); state.discoveryFeedback.clear(); state.discoveryUndo=null;
    state.allowReference = false;
    state.allowRelated = false;
    syncFavoriteButtons();renderLibrary();
    if(discoveryActive()&&!state.restCompleted){state.top=[];discoveryNext('restart',[]);}
    toast('Đã đặt lại hồ sơ trên thiết bị này.');
  });

  $('libraryCount').textContent = window.HSRecommender && Array.isArray(window.SOUNDS)
    ? `${window.SOUNDS.length} bài hát · Bản thử nghiệm V2.8`
    : 'Không tải được thư viện';
  const progress = $('scrollProgress');
  function updateScrollProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const fraction = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progress.style.transform = `scaleX(${fraction})`;
  }
  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  window.addEventListener('resize', updateScrollProgress);
})();
