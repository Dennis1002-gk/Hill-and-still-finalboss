(() => {
  'use strict';
  let panel = null;
  const valid = (v, length) => typeof v === 'string' && (length === 11 ? /^[A-Za-z0-9_-]{11}$/.test(v) : /^[A-Za-z0-9]{22}$/.test(v));
  function stop() { if (panel) { panel.remove(); panel = null; } }
  function link(label, url) {
    const a = document.createElement('a');
    a.textContent = label; a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.style.cssText = 'display:inline-block;margin:4px 14px 4px 0;text-decoration:underline;color:inherit';
    return a;
  }
  function open(sound, card) {
    stop();
    const id = String(sound.id || sound.ID || '');
    const entry = window.HS_PLAYBACK_LINKS?.[id] || {};
    const yt = valid(entry.youtube, 11) ? entry.youtube : null;
    const sp = valid(entry.spotify, 22) ? entry.spotify : null;
    const tier = entry.evidence || 'LEGACY_UNVERIFIED';
    const title = String(sound.title || sound.Title || '');
    const artist = String(sound.artist || sound.Artist || '');
    const query = encodeURIComponent(title + ' ' + artist + ' official');
    panel = document.createElement('section');
    panel.className = 'panel hs-playback';
    panel.setAttribute('aria-label', 'Trình phát nhạc');
    panel.style.cssText = 'grid-column:1/-1;min-width:0;margin:8px 0;padding:16px';
    const header = document.createElement('div');
    header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap';
    const heading = document.createElement('strong');
    heading.textContent = title + ' — ' + artist;
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'secondary'; close.textContent = 'Đóng trình phát';
    close.addEventListener('click', stop);
    header.append(heading, close);
    const notice = document.createElement('p');
    notice.textContent = yt ? (tier === 'ARTIST_SOURCE' ? 'Mã video có bằng chứng từ trang nghệ sĩ hoặc hãng đĩa; chưa kiểm tra phát trực tiếp.' : 'Mã video ứng viên chưa xác minh bản thu; kiểm tra đúng bài trước khi nghe.') : 'Chưa có video YouTube đối chiếu. Spotify có thể chỉ phát đoạn nghe thử.';
    notice.style.fontSize = '0.85rem';
    const frameHost = document.createElement('div');
    const controls = document.createElement('div');
    controls.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin:8px 0';
    function embed(provider) {
      frameHost.replaceChildren();
      const iframe = document.createElement('iframe');
      iframe.title = 'Trình phát ' + provider + ': ' + title;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      iframe.style.cssText = 'display:block;width:100%;border:0;border-radius:12px;';
      if (provider === 'YouTube' && yt) {
        iframe.src = 'https://www.youtube-nocookie.com/embed/' + yt + '?autoplay=0&playsinline=1';
        iframe.style.aspectRatio = '16/9';
        iframe.style.minHeight = '200px';
      } else if (provider === 'Spotify' && sp) {
        iframe.src = 'https://open.spotify.com/embed/track/' + sp;
        iframe.height = '152';
      } else return;
      frameHost.append(iframe);
    }
    for (const provider of [yt && 'YouTube', sp && 'Spotify'].filter(Boolean)) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'secondary'; button.textContent = provider === 'YouTube' && tier !== 'ARTIST_SOURCE' ? 'Thử video YouTube (chưa xác minh)' : 'Nghe bằng ' + provider;
      button.addEventListener('click', () => embed(provider)); controls.append(button);
    }
    const fallback = document.createElement('div');
    fallback.append(link('Tìm trên YouTube', 'https://www.youtube.com/results?search_query=' + query));
    if (yt) fallback.append(link(tier === 'ARTIST_SOURCE' ? 'Mở video YouTube' : 'Mở video ứng viên trên YouTube', 'https://www.youtube.com/watch?v=' + yt));
    if (sp) fallback.append(link('Mở Spotify', 'https://open.spotify.com/track/' + sp));
    else fallback.append(link('Tìm trên Spotify', 'https://open.spotify.com/search/' + query));
    if (!yt && !sp) notice.textContent = 'Chưa có mã bản thu đối chiếu. Hãy chọn đúng bài và nghệ sĩ trên nền tảng gốc; không tự phát một kết quả tìm kiếm.';
    panel.append(header, notice, controls, frameHost, fallback);
    card.after(panel);
    // Wait for explicit provider selection; no remote frame on opening the panel.
    panel.scrollIntoView({block:'nearest',behavior:'smooth'});
  }
  window.HSPlayback = { open, stop };
})();
