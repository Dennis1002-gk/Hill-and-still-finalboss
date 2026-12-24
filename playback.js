(() => {
  'use strict';
  let panel = null;
  let activeTrack = null;
  let activeMount = null;
  let youtubePlayer = null;
  let youtubeAPI = null;
  let generation = 0;
  function report(state,provider="YouTube"){
    if(activeTrack)window.dispatchEvent(new CustomEvent("hs-playback-state",{detail:{trackId:activeTrack,state,provider}}));
  }
  function disposePlayer() {
    report("stopped");
    generation += 1;
    const old = youtubePlayer;
    youtubePlayer = null;
    if (old) { try { old.destroy(); } catch (_) {} }
  }
  // Load the official API only when a YouTube source is selected.
  function loadYouTubeAPI() {
    if (window.YT && typeof window.YT.Player === 'function') return Promise.resolve(window.YT);
    if (youtubeAPI) return youtubeAPI;
    youtubeAPI = new Promise((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady;
      const script = document.createElement('script');
      let settled = false;
      let timer;
      function finish(ok) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (window.onYouTubeIframeAPIReady === ready) window.onYouTubeIframeAPIReady = previous;
        if (ok) resolve(window.YT);
        else { script.remove(); reject(new Error('YouTube API unavailable')); }
      }
      function ready() {
        try { if (typeof previous === 'function') previous(); }
        finally { finish(!!(window.YT && typeof window.YT.Player === 'function')); }
      }
      window.onYouTubeIframeAPIReady = ready;
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => finish(false);
      timer = setTimeout(() => finish(false), 12000);
      document.head.append(script);
    }).catch(error => { youtubeAPI = null; throw error; });
    return youtubeAPI;
  }
  const valid = (v, length) => typeof v === 'string' && (length === 11 ? /^[A-Za-z0-9_-]{11}$/.test(v) : /^[A-Za-z0-9]{22}$/.test(v));
  function stop() { disposePlayer(); if (panel) { panel.remove(); panel = null; } activeTrack=null;activeMount=null; }
  function link(label, url) {
    const a = document.createElement('a');
    a.textContent = label; a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.style.cssText = 'display:inline-block;margin:4px 14px 4px 0;text-decoration:underline;color:inherit';
    return a;
  }
  function sourcesFor(id) {
    const base = window.HS_PLAYBACK_LINKS?.[id];
    const listening = window.HS_LISTENING_PLAYBACK_LINKS?.[id];
    const result = {};
    for (const [provider, length] of [['youtube', 11], ['spotify', 22]]) {
      if (valid(listening?.[provider], length)) result[provider] = listening[provider];
      else if (valid(base?.[provider], length)) result[provider] = base[provider];
    }
    return result;
  }
  function open(sound, card, mount = null) {
    // A delayed click from a removed list item must not stop the current track.
    if (!card?.isConnected || (mount && !mount.isConnected)) return;
    stop();
    const id = String(sound.id || sound.ID || '');
    activeTrack=id;activeMount=mount;
    const entry = sourcesFor(id);
    const yt = valid(entry.youtube, 11) ? entry.youtube : null;
    const sp = valid(entry.spotify, 22) ? entry.spotify : null;
    const title = String(sound.title || sound.Title || '');
    const artist = String(sound.artist || sound.Artist || '');
    const query = encodeURIComponent(title + ' ' + artist + ' official');
    panel = document.createElement('section');
    panel.className = 'panel hs-playback';
    const owner=panel;
    panel.setAttribute('aria-label', 'Trình phát nhạc');
    panel.style.cssText = 'grid-column:1/-1;min-width:0;margin:8px 0;padding:16px';
    const header = document.createElement('div');
    header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap';
    const heading = document.createElement('strong');
    heading.textContent = title + ' — ' + artist;
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'secondary'; close.textContent = 'Đóng trình phát';
    close.addEventListener('click', () => { if (panel === owner && owner.isConnected) stop(); });
    header.append(heading, close);
    const notice = document.createElement('p');
    notice.textContent = 'YouTube / Spotify — thời lượng phát tùy nền tảng.';
    notice.style.fontSize = '0.85rem';
    const frameHost = document.createElement('div');
    const controls = document.createElement('div');
    controls.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin:8px 0';
    notice.setAttribute('role', 'status');
    const sourceButtons = new Map();
    function embed(provider, reason = '', automatic = false) {
      if(panel!==owner||!owner.isConnected)return;
      if(provider==='YouTube'&&!yt||provider==='Spotify'&&!sp)return;
      disposePlayer();
      for (const [source, button] of sourceButtons) {
        button.setAttribute('aria-pressed', String(source === provider));
      }
      const token = generation;
      frameHost.replaceChildren();
      const iframe = document.createElement('iframe');
      iframe.title = 'Trình phát ' + provider + ': ' + title;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      iframe.style.cssText = 'display:block;width:100%;border:0;border-radius:12px;';
      if (provider === 'YouTube' && yt) {
        iframe.src = 'https://www.youtube-nocookie.com/embed/' + yt + '?enablejsapi=1&playsinline=1&origin=' + encodeURIComponent(window.location.origin);
        iframe.style.aspectRatio = '16/9';
        iframe.style.minHeight = '200px';
        notice.textContent = 'YouTube · Thời lượng tùy video.';
      } else if (provider === 'Spotify' && sp) {
        iframe.src = 'https://open.spotify.com/embed/track/' + sp;
        iframe.height = '152';
        notice.textContent = reason + 'Spotify · Có thể chỉ phát đoạn nghe thử. Nếu trình phát không tải, hãy dùng liên kết Mở trực tiếp trên Spotify.';
      } else return;
      frameHost.append(iframe);
      if (provider !== 'YouTube') {report('unverified','Spotify');return;}
      const active = () => generation === token && panel===owner && frameHost.isConnected;
      function handleError(event) {
        if (!active()) return;
        report('failed');
        const code = Number(event.data);
        const prefix = 'YouTube không phát được (mã ' + code + '). ';
        if (sp) {
          embed('Spotify', prefix + 'Đã chuyển sang Spotify. ');
        } else {
          notice.textContent = prefix + 'Chưa có nguồn Spotify đã đối chiếu. Hãy thử mở video trên YouTube hoặc tìm đúng bài trên nền tảng gốc.';
        }
      }
      loadYouTubeAPI().then(YT => {
        if (!active()) return;
        const player = new YT.Player(iframe, {events:{onError:handleError,onStateChange:event=>{if(!active())return;const states={1:'playing',2:'paused',0:'ended',3:'buffering',5:'paused','-1':'paused'};if(states[event.data])report(states[event.data]);}}});
        if(active())youtubePlayer=player;else{try{player.destroy();}catch(_){}}
      }).catch(() => {
        if (!active()) return;
        if (automatic && sp) {
          embed('Spotify', 'Không kết nối được bộ điều khiển YouTube. Đã mở Spotify cho cùng bài. ');
          return;
        }
        notice.textContent = 'Không kết nối được bộ điều khiển YouTube. Nếu video không phát, hãy mở trực tiếp trên YouTube.';
      });
    }
    for (const provider of [yt && 'YouTube', sp && 'Spotify'].filter(Boolean)) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'secondary'; button.textContent = 'Nghe bằng ' + provider;
      sourceButtons.set(provider, button);
      button.addEventListener('click', () => embed(provider)); controls.append(button);
    }
    const fallback = document.createElement('div');
    if (yt) fallback.append(link('Mở trực tiếp trên YouTube', 'https://www.youtube.com/watch?v=' + yt));
    else fallback.append(link('Tìm trên YouTube', 'https://www.youtube.com/results?search_query=' + query));
    if (sp) fallback.append(link('Mở trực tiếp trên Spotify', 'https://open.spotify.com/track/' + sp));
    else fallback.append(link('Tìm trên Spotify', 'https://open.spotify.com/search/' + query));
    if (!yt && !sp) notice.textContent = 'Chưa có mã bản thu đối chiếu. Hãy chọn đúng bài và nghệ sĩ trên nền tảng gốc; không tự phát một kết quả tìm kiếm.';
    panel.append(header, notice, controls, fallback, frameHost);
    if(mount)mount.append(panel);else card.after(panel);
    if (yt) embed('YouTube', '', true); else if (sp) embed('Spotify');
    if (panel === owner && owner.isConnected) owner.scrollIntoView({block:'nearest',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }
  function retainFor(mount,ids){
    if(!panel)return false;
    if(panel.isConnected&&activeMount===mount&&ids.includes(activeTrack))return true;
    stop();return false;
  }
  window.HSPlayback = { open, stop, sourcesFor, retainFor };
})();
