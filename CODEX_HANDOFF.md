# HILL AND STILL — Codex engineering handoff
Date: 2026-12-06. Base branch: library-v3-clean-audit. Production main must remain unchanged.

## Current state
The branch serves an isolated 1,040-track metadata preview; the 476 proposed additions are staging only, not a finalized V3 library. No clinical efficacy or independently verified emotional outcomes are established.
- app.js: listening buttons in Top 5 and My Music; stops playback on navigation, new session, refresh and quiet-rest start.
- playback.js: one third-party iframe, YouTube first when a historical ID exists, Spotify otherwise, explicit search links when neither exists.
- data/playback-links.js: 727 Spotify ID candidates, 26 YouTube ID candidates, all historical source matches; availability, correct recording and embeddability are not live-validated.
- index.html: loads playback scripts. Some old UI copy remains inconsistent with playback feature.
- data/v3/: audit manifests, expanded review, popularity screening, provenance notes. 1,516 total candidate entries including 476 additions. Do not treat them as finalized or validated. Do not alter research data or invent features.

## Codex work package
1. Pull latest branch, create a separate engineering branch from it (e.g. codex/playback-v3), inspect changes and existing test setup. Avoid concurrent edits on same files.
2. Test the actual static site in a browser via local HTTP on desktop and mobile sizes. Validate Top 5 and My Music buttons, title/artist correspondence, one active iframe, provider switching, closing, navigation, favorites, refresh, blocked/unavailable video fallback. Check JS errors and regressions. Fix inconsistent UI copy and any lifecycle issues.
3. Keep D quiet-rest condition silent; stop any player before D starts; avoid counting opening an iframe as evidence of listening. Do not send preview research data or change condition assignment, scoring weights, consent, or Supabase.
4. Improve playback reliability via official YouTube embed mechanisms; handle autoplay restrictions and errors honestly. Preserve player branding/controls and ads, no audio extraction, no shared Premium or forced sign-in. Keep volume user controlled. Do not send mood/stress responses to external services.
5. For additional video IDs, use official YouTube Data API if authorized (server-side or offline, never publish credentials). Store per-track source, video ID, title/channel, check date and embeddability result; do not guess IDs or select first search result blindly. Preserve external search links for unknown matches. If quota/credentials missing, record blocker, don't claim completion.
6. Keep 1,040 legacy tracks unchanged and 476 additions staged until separate catalog review. Do not train on Spotify content or redistribute restricted data; review applicable rights and policies. Do not claim video license flag grants reuse rights.
7. Add automated tests where feasible and a reproducible manual test report, including actual tested IDs and browser limitations. Report counts by verified/unverified playback and provider; distinguish static tests from live playback tests.
8. Open a draft PR back to library-v3-clean-audit with summary, tests, blockers and changed files; no merge to main or production deployment without owner approval.

## Research workstream
ChatGPT continues data provenance, catalog eligibility, genre cleanup, and experimental methodology separately when invoked. Use GitHub commits and PR as shared state. No autonomous agent-to-agent connection is assumed. Owner needs to launch/assign the Codex task once, then share the PR or commit for review.
