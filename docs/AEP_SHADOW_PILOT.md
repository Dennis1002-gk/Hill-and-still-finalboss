# HS-AEP shadow 0.1 — engineering pilot
2026-12-07. This isolated planner is not wired into the live recommender, does not change A/B/C/D, and cannot authorize playback. The explicit self-reported VA input is separate from music VA; no inference of user state from audio. Linear waypoints are a design hypothesis, not a validated intervention. The objective weights (target 55%, transition 25%, interval width 15%, preference 5%) are provisional engineering choices; no listener response data used. Exact recording and normalized artist exclusions, OOD rejection and manual readiness/identity/rights/suitability/evaluation gates. Artist aliases and recording variants require independent review. Beam search width 24 is approximate; partial paths returned without loosening constraints. Replan only after explicit user feedback, stop if uncomfortable or requested. Played IDs should include recording IDs as appropriate. Fixture mode is synthetic and never a source for user-facing recommendation. No automatic playback in either mode.

Actual JS execution of saved functions against pinned readiness CSV blob 958cefe4e1985382f6cf09a3f519543bb5a75ba7 and synthetic fixtures:

```json
{
  "tests": 13,
  "actual_catalog_rows": 1516,
  "actual_catalog_eligible": 0,
  "fixture_route": [
    "t0",
    "t2",
    "t4",
    "t7",
    "t9"
  ],
  "benchmark": {
    "scenarios": 60,
    "beam_better": 45,
    "ties": 15,
    "beam_worse": 0,
    "greedy_mean_cost": 0.7530422639849003,
    "beam_mean_cost": 0.7138780217266666,
    "relative_reduction": 0.05200802681510441
  }
}
```

The benchmark compares the same mathematical objective for greedy (beam=1) vs beam=24; lower is better, not evidence of emotional improvement. No real catalog has passed the gate. Node/browser execution pending. Reproduce: node tests/aep-shadow.test.js. Before deployment: external MERP validation, recording checks, explicit self-report UX, user-controlled stop, consent and privacy review, human-subject study with appropriate safeguards and no clinical claims. No Codex use.
