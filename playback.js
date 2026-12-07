(() => {
  'use strict';

  let active = null;
  let youtubeAPI = null;

  function loadYouTubeAPI() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (youtubeAPI) return youtubeAPI;

    youtubeAPI = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.referrerPolicy = 'strict-origin';
      const timeout = window.setTimeout(fail, 12000);

      function fail() {
        window.clearTimeout(timeout);
        delete window.onYouTubeIframeAPIReady;
        script.remove();
        reject(new Error('YouTube IFrame API unavailable'));
      }

      window.onYouTubeIframeAPIReady = () => {
        window.clearTimeout(timeout);
        delete window.onYouTubeIframeAPIReady;
        script.removeEventListener('error', fail);
        resolve(window.YT);
      };
      script.addEventListener('error', fail, { once: true });
      document.head.append(script);
    }).catch((error) => {
      youtubeAPI = null;
      throw error;
    });
    return youtubeAPI;
  }

  function removeEmbed(session) {
    const embed = session.embed;
    if (!embed) return;
    session.embed = null;
    embed.button.setAttribute('aria-pressed', 'false');
    window.clearTimeout(embed.timeout);
    try {
      embed.player?.destroy();
    } finally {
      embed.frame.remove();
    }
  }

  function stop(container) {
    if (!active || (container && !container.contains(active.panel))) return;
    const session = active;
    active = null;
    session.trigger.setAttribute('aria-expanded', 'false');
    try {
      removeEmbed(session);
    } finally {
      session.panel.remove();
    }
  }

  function makeLink(label, url) {
    const link = document.createElement('a');
    link.textContent = label;
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function monitorYouTube(session, embed) {
    const isCurrent = () => active === session && session.embed === embed;
    const unconfirmed = () => {
      if (isCurrent()) {
        session.status.textContent = 'Chưa xác nhận được trình phát YouTube đã sẵn sàng. Bạn có thể thử nút phát trong khung hoặc dùng liên kết bên dưới.';
      }
    };
    embed.timeout = window.setTimeout(unconfirmed, 12000);
    loadYouTubeAPI().then((YT) => {
      if (!isCurrent()) return;
      embed.player = new YT.Player(embed.frame, {
        events: {
          onReady() {
            if (!isCurrent()) return;
            window.clearTimeout(embed.timeout);
            session.status.textContent = 'Nhấn nút phát trong trình phát YouTube để nghe.';
          },
          onAutoplayBlocked() {
            if (!isCurrent()) return;
            window.clearTimeout(embed.timeout);
            session.status.textContent = 'Trình duyệt đã chặn phát tự động. Hãy nhấn nút phát trong trình phát YouTube.';
          },
          onError(event) {
            if (!isCurrent()) return;
            const hadFocus = document.activeElement === embed.frame;
            removeEmbed(session);
            if (hadFocus) embed.button.focus();
            session.status.textContent = 'Không phát được video trong khung YouTube (mã ' + event.data + '). Hãy thử nguồn khác hoặc mở liên kết bên dưới.';
          }
        }
      });
    }).catch(() => {
      window.clearTimeout(embed.timeout);
      unconfirmed();
    });
  }

  function open(sound, card, trigger) {
    stop();
    const entry = window.HS_PLAYBACK_LINKS?.[sound.id] || {};
    const youtube = typeof entry.youtube === 'string' && /^[A-Za-z0-9_-]{11}$/.test(entry.youtube) ? entry.youtube : null;
    const spotify = typeof entry.spotify === 'string' && /^[A-Za-z0-9]{22}$/.test(entry.spotify) ? entry.spotify : null;
    const { title, artist } = sound;
    const query = encodeURIComponent([title, artist].filter(Boolean).join(' ') + ' official');
    const panel = document.createElement('section');
    panel.className = 'panel hs-playback';
    panel.setAttribute('aria-label', 'Trình phát nhạc');

    const header = document.createElement('div');
    header.className = 'hs-playback-header';
    const heading = document.createElement('h3');
    heading.textContent = [title, artist].filter(Boolean).join(' — ');
    heading.tabIndex = -1;
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'secondary';
    close.textContent = 'Đóng trình phát';
    close.addEventListener('click', () => {
      stop();
      trigger.focus();
    });
    header.append(heading, close);

    const status = document.createElement('p');
    status.className = 'hs-playback-status';
    status.setAttribute('role', 'status');
    const controls = document.createElement('div');
    controls.className = 'hs-playback-controls';
    const frameHost = document.createElement('div');
    const fallback = document.createElement('div');
    fallback.className = 'hs-playback-links';
    fallback.append(makeLink('Tìm trên YouTube', 'https://www.youtube.com/results?search_query=' + query));
    if (youtube) fallback.append(makeLink('Mở video YouTube', 'https://www.youtube.com/watch?v=' + youtube));
    if (spotify) fallback.append(makeLink('Mở Spotify', 'https://open.spotify.com/track/' + spotify));
    else fallback.append(makeLink('Tìm trên Spotify', 'https://open.spotify.com/search/' + query));

    const session = { panel, status, trigger, embed: null };
    active = session;
    trigger.setAttribute('aria-expanded', 'true');

    function selectProvider(provider, button) {
      if (session.embed?.provider === provider) return;
      removeEmbed(session);
      button.setAttribute('aria-pressed', 'true');

      const frame = document.createElement('iframe');
      frame.title = 'Trình phát ' + provider + ': ' + heading.textContent;
      // YouTube needs the embedding origin as client identification.
      frame.referrerPolicy = 'strict-origin';
      frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      if (provider === 'YouTube') {
        const url = new URL('https://www.youtube-nocookie.com/embed/' + youtube);
        url.search = new URLSearchParams({ enablejsapi: '1', origin: location.origin, playsinline: '1' });
        frame.src = url.href;
        frame.className = 'hs-playback-youtube';
        status.textContent = 'Đang mở YouTube…';
      } else {
        frame.src = 'https://open.spotify.com/embed/track/' + spotify;
        frame.height = '152';
        status.textContent = 'Nếu khung Spotify không phát được, hãy dùng liên kết bên dưới.';
      }
      const embed = { frame, provider, button };
      session.embed = embed;
      frameHost.append(frame);
      if (provider === 'YouTube') monitorYouTube(session, embed);
    }

    const providers = [youtube && 'YouTube', spotify && 'Spotify'].filter(Boolean);
    for (const provider of providers) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'secondary';
      button.textContent = 'Mở trình phát ' + provider;
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => selectProvider(provider, button));
      controls.append(button);
    }

    panel.append(header);
    if (providers.length) {
      const notice = document.createElement('p');
      notice.className = 'hs-playback-notice';
      notice.textContent = 'Bản thu đối chiếu theo dữ liệu cũ. YouTube và Spotify có thể có quảng cáo, giới hạn vùng hoặc chỉ cung cấp bản nghe thử.';
      panel.append(notice, controls);
    }
    panel.append(status, frameHost, fallback);
    card.after(panel);
    if (providers.length) selectProvider(providers[0], controls.firstElementChild);
    else status.textContent = 'Chưa có mã bản thu đối chiếu. Hãy tìm theo tên bài và nghệ sĩ trên nền tảng gốc.';
    heading.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'nearest' });
  }

  window.addEventListener('pagehide', () => stop());
  window.HSPlayback = { open, stop };
})();
