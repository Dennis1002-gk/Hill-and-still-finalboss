# Research pilot — consolidated protocol and intake handoff

Current status: gated preview, no live participant intake. The new engine 2.3.0 and protocol hs-pilot-2.3 supersede the archived 2.1 draft below. See [survey-weight decision](ALGORITHM_WEIGHTS_V22.md) and `research/pilot23-intake-reviewed.sql`. The new API gate `HS_PILOT23_ENABLED` defaults to closed. No SQL applied. Teacher consultation was reported by the owner; individual consent, school requirements, approved recordings, server configuration and isolated end-to-end tests remain release gates. The homepage now allows ordinary local music discovery without research registration. The original checklists below are dated snapshots; the later intake handoff supersedes the earlier QA-only implementation description.

## Original file: `docs/RESEARCH_PILOT_RELEASE_CHECKLIST.md`

[Original at pinned commit](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/0da243b76a8ffb4a0b147e60ad6818ef46056025/docs/RESEARCH_PILOT_RELEASE_CHECKLIST.md)

# Research pilot 2.1 — release checklist (2026-12-07)
Status: QA only, not authorized for human data collection. Based on Work commit fb410164d37611f2a165e61928d9cbe9c6108410. No changes to main, existing app.js, ai/recommender.js, catalog, Supabase, or prior records.

## Existing-data audit (read-only)
43 stored consent-flagged submissions: A12 B10 C11 D10, 43 distinct codes, no obvious TEST-/QA-/SIM- prefix. All algorithm/exposure protocol 2.0.0. A12 B9 C11 reported listening; B1 reported no listening. All submissions 26–27 Nov 2026. Source provenance and consent/assent cannot be established from these flags. No raw records included. Main's research app uses manual group selection, external self-paced listening, and 120s quiet rest. Work preview disables database submissions. Main catalog file differs from the 1,040-track preview, so never pool by algorithm version alone.

## Draft procedure for teacher review
- Confirm teacher/school approval, age-appropriate informed voluntary participation and parental permission/assent where required; no adverse consequence for declining, no induced distress, no health diagnosis. Stop at any time and seek trusted adult support if uncomfortable. Explain how to withdraw before de-identification, who can access data, retention/deletion, and third-party playback.
- Freeze exact recommender V2 code, catalog hash, playback source policy and protocol ID. School reviews the actual track pool and audio suitability/rights before activation; unreviewed tracks must not be used. Do not quietly substitute recordings or alter historical A/B/C/D definitions. Review consequences of any safety filter, fix it before data collection and label the new cohort.
- Teacher generates one randomized allocation list in blocks of four, retains it privately, reveals the next assignment only after consent and baseline check-in. One participant per slot; no reroll or self-selection. Allocation tool creates anonymous slots only, not participant records. Preserve allocation log with teacher, not in public repository.
- A fixed reference list; B genre preference; C state + goal + preference; D quiet rest. Proposed standardized exposure 120 seconds for all, with comfortable volume, optional stopping and no forced listening. Choose a track from assigned list before exposure; avoid refresh during trial; record interruptions, self-reported listened duration and completion separately from timer. Do not claim browser timer or provider ID proves audio listening. Teacher monitors consistent conditions.
- Primary outcome proposal: pre-stress minus post-stress (0–10); secondary: energy change (1–5), goal attainment and satisfaction. Predefine C vs B and C vs D contrasts, uncertainty and missingness, do not discard no-listening rows simply because outcome is unfavorable. A/B/C/D comparisons are exploratory if small. Plan sample size from justified effect/variance or state feasibility target; 80–120 slots not a power calculation. Do not combine old protocol 2.0 self-paced rows with new 2.1 cohort.
- Data minimization: anonymous study code, group, protocol/catalog version, pre/post scales, exposure status and duration, no names/emails, unnecessary free text or health history. Adult-controlled access, no public results of individual participants. Check applicable school rules before release.

## QA implementation
research-pilot.html runs a synthetic fixed input only; no audio, no actual participant fields, no network submission or persistent storage. Generates balanced allocation CSV, checks 1,040 rows and V2, displays recommendation IDs, 120s elapsed clock, interruption/cancel and local QA receipt. 16 assertions executed in JS runtime; Node test wrapper added. Full browser and production integration not verified. QA receipts intentionally not eligible and must never enter human data tables.

## Live release blockers and acceptance
1. Teacher/school approval and reviewed playable track pool, exact version and standardized protocol confirmed.
2. Use a separate cohort/protocol and access-controlled intake, not merely restoring anonymous INSERT to old table. Current RLS observed allows anon/authenticated insert with consent flag; this is not participant verification. Implement server-side one-time assignment validation, idempotency, range/version validation and restricted write; separate synthetic QA from actual data. Do not publish service secrets. Adult-controlled read access, retention and withdrawal procedure.
3. Test on isolated non-production data store with explicitly synthetic data; verify server rejects invalid group, duplicate, missing consent, unapproved version and invalid scores. Test all arms including interruption and cancellation. No production writes until approved.
4. Verify actual playback/recordings and submit flow on the teacher-approved deployment, then release link. Do not recruit using QA or old unverified link.

---

## Original file: `docs/PILOT21_AUTOSAVE_HANDOFF.md`

[Original at pinned commit](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/0da243b76a8ffb4a0b147e60ad6818ef46056025/docs/PILOT21_AUTOSAVE_HANDOFF.md)

# Pilot 2.1 consent-once and completion autosave
2026-12-07. Owner reports teacher consultation and approval. Individual informed voluntary assent/consent and applicable parent permission still required; adult teacher controls invitations, storage and withdrawal. No real data collection activated in this change.

- QA page: moved synthetic confirmation to beginning; no repeat checkbox at finish.
- New participant page research-study.html: single informed opt-in, baseline before assignment, teacher-issued one-time invitation, V2 frozen 1,040-track pool guard, timer, self-reported completion/interruption, post scales; completion button sends automatically with no second consent. Declining opens non-research preview. No names, emails or health history. No persistent client storage or analytics added. A/B/C/D unchanged.
- Core validates consent/version/scales and locks payload during retry. 18 JS assertions on mocked transport executed; concurrent submissions only call transport once. Not a browser or database end-to-end test.
- api/research-pilot.js is closed unless HS_PILOT_ENABLED=true and server-only URL/key configured. It hashes invitations before service-only RPCs. SQL draft research/pilot21-intake-reviewed.sql creates separate tables, RLS, no anon/authenticated grants, invoker functions executable only by service_role, server-assigned arm and idempotent receipt. No SQL applied, no key added, no invitation issued. Existing 43 submissions untouched.
- Before live activation: adult teacher reviews exact playlist/rights and age suitability, protocol, retention/access and withdrawal process; confirm no actual data in QA. Review SQL and apply to isolated test DB, test correct/invalid/expired tokens, no consent, duplicate, mismatched group, too-early completion, range checks, retries, and all four arms; confirm no anonymous read/write. Configure server secrets in Vercel only through adult-controlled settings, never chat/repository; seed cryptographically random individual invitations (hash stored, teacher retains codes privately), approve real deployment and enable intake. Timer is not verification of listening. Current draft does not store mood/goal/genre or chosen recording ID; decide with teacher whether minimal additional metadata is necessary for reproducibility before release.
- Do not publish invitation codes or participant data in GitHub. No change to main, Work catalog, research algorithm or historic data. The participant page is a gated preview, not yet a link for recruiting students.
