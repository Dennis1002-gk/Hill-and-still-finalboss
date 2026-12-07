# Playback verification for the 1,040-track preview

Test date: 2026-12-06. Base: `library-v3-clean-audit` at `105e019`.
The playback changes cover this isolated preview. The 476 proposed additions are still staged in the research CSV.

## Automated checks

From the repository root:

```sh
node --check app.js
node --check playback.js
node --test tests/*.test.js
python -m http.server 3000 --bind 127.0.0.1
```

With the server running and Playwright for Python installed, run this in a second terminal:

```sh
HS_CHROMIUM=/usr/bin/chromium python tests/playback-browser.py
```

Omit `HS_CHROMIUM` if using Playwright's bundled Chromium. `HS_TEST_URL` can point to the root of a different local HTTP server.

- Node passed both test files. The audit checks all 1,040 served records, the 300 original null valence values, historical playback ID syntax and counts, and A/B/C/D recommendation behavior. These checks evaluate the local files.
- Playwright passed at 1440 × 900, 390 × 844 and 320 × 740 in Chromium 156.0.8078.79. It used the actual app over local HTTP and simulated the provider responses. It covered Top 5 and My Music, title and artist, one iframe, switching providers, an API request failure and retry, stale events, error 150, blocked autoplay, search-only links, closing and focus, navigation, favorites, filtering, both kinds of refresh, and the full D timer with a virtual clock. No uncaught page errors, research submissions or provider requests during D were observed.
- Choosing “Nghe nhạc” only opens the panel. The listening question remains blank until the participant answers. The preview submit button stays disabled. D disables in-app playback throughout the assigned session, including evaluation, until a new A/B/C session or a page reload.

## Live provider and manual checks

A separate run at 390 × 844 reached `00:00` after 121.0 seconds of real time from the Start click. The evaluation appeared with the listening field hidden, zero iframes, zero requests to YouTube, Spotify or Supabase, and zero uncaught page errors.

Chromium loaded the actual static site over local HTTP at 1440 × 900 and 390 × 844. Both views showed the correct title and artist from the catalog, the expected provider frame URLs, a single iframe while switching sources, and the visible fallback links. The YouTube IFrame API request failed through the environment's proxy. Chromium also rejected the certificate chain for both embed hosts. The HTTPS checks below used the environment's trusted CA chain and confirmed HTTP responses separately. An HTTP 200 or a matching page title does not verify media playback, playability in other regions, or the exact recording.

| Track | Provider and historical ID | Live observation |
| --- | --- | --- |
| S580 · Would That I · Hozier | Spotify `37zuIvk4KBkAxxLJsxJaHq` | HTTP 200, response title matched. Chromium did not play audio. |
| S445 · In the End · Linkin Park | YouTube `eVTXPUF4Oz4` | HTTP 200 from the embed endpoint. No browser playback or current video identity verified. |
| S455 · Creep · Radiohead | YouTube `XFkzRNyygfk` | HTTP 200 from the embed endpoint. No browser playback or current video identity verified. |
| S445 · In the End · Linkin Park | Spotify `60a0Rd6pjrkxjPbaKzXjfq` | HTTP 200, response title matched. Chromium did not play audio. |
| S004 · Ước Gì · Mỹ Tâm | No stored ID | Top 5 displayed the correct title and artist, both search links and zero iframes. |

Manual reproduction on a browser that can reach both providers:

1. Open the local site. In Discover, use condition A in a test session and create Top 5. Open “Ước Gì” to check both search links, then “Would That I” to check Spotify. Press the provider's play control, confirm the recording and artist in that player, and observe progress or audio.
2. Favorite “Would That I” and open it again from My Music. To reproduce the two YouTube cases directly, seed a test browser profile with the existing catalog entries by running the following in its console on the local origin, then open My Music. Appending preserves the prior local test favorites.

   ```js
   const key = 'hs_v2_personal_collection';
   const tracks = [
     { id: 'S445', title: 'In the End', artist: 'Linkin Park', genre: 'rock' },
     { id: 'S455', title: 'Creep', artist: 'Radiohead', genre: 'rock' }
   ];
   const saved = JSON.parse(localStorage.getItem(key) || '[]');
   const additions = tracks.filter(track => !saved.some(item => item.id === track.id));
   localStorage.setItem(key, JSON.stringify([...saved, ...additions]));
   ```

3. Open “In the End”, press Play in the YouTube frame and verify the recording. Switch to Spotify and confirm the YouTube frame disappears. Repeat with “Creep”. To reproduce a network failure, use the browser's network request blocking for the YouTube IFrame API, reload the local page and open the track again. Confirm the panel offers the fallback links even if readiness cannot be determined.
4. Close the panel and check that keyboard focus returns to “Nghe nhạc”. Open it again and test navigation, creating a new session, and refreshing the page. For D, start the 2-minute timer, confirm there is no iframe, and confirm no listening question after the timer. Leaving Discover during the timer resets the incomplete rest. A real unavailable embed may differ by browser, region or account.

## Catalog and rights

| Provider | Historical candidates | Live media playback verified | Playback unverified |
| --- | ---: | ---: | ---: |
| YouTube | 26 | 0 | 26 |
| Spotify | 727 | 0 | 727 |

Of the 1,040 served tracks, 26 have both providers, 701 have Spotify only, and 313 have neither. Two historical IDs per provider were sampled against live service endpoints. The rest were checked locally for ID format and catalog membership. Every ID remains a candidate for playback. No YouTube Data API credential was configured for this task, so no new IDs, titles, channels or embeddability results were added to the catalog.

The official YouTube embed keeps the provider controls and uses the embedding origin as client identification. Playback starts in the provider's visible controls and the app does not adjust volume. The preview sends no mood, stress, condition assignment, consent, or evaluation payload to the providers or Supabase. The providers can receive the track requested and the embedding origin during a user-initiated open. This patch neither republishes audio nor establishes rights to reuse historical source data. Catalog provenance, rights and the 476 staged additions remain separate from playback testing.

- [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference)
- [YouTube Data API videos.list](https://developers.google.com/youtube/v3/docs/videos/list)
- [YouTube API developer policies](https://developers.google.com/youtube/terms/developer-policies)
- [Spotify developer policy](https://developer.spotify.com/policy)
