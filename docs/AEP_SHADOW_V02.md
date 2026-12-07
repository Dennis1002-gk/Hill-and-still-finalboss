# HS-AEP V0.2 engineering sensitivity study
2026-12-07. Isolated shadow planner, no live integration, no clinical claims. V0.1 retained. V0.2 fixes alias exclusion and permits explicit remaining step count (0–8). Weight experiments restricted to synthetic fixture mode; catalog weights unchanged, all existing readiness gates preserved. Six predefined configurations tested on independent seeded synthetic scenarios (100 development, 100 evaluation), same pool and beam width 12 for each configuration. Metrics: mean waypoint distance, final endpoint distance, maximum consecutive jump incl. initial state, mean interval width (not calibrated listener uncertainty), mean preference (higher better), completion rate. No metric represents listener response. No claim of globally optimal weights; results demonstrate trade-offs, not a learned human-effect model. Oracle enumerates every feasible route on 24 small synthetic catalogs (8 tracks, 4 steps, beam width 24), using V0.1 weights. Source readiness blob 958cefe4e1985382f6cf09a3f519543bb5a75ba7. JavaScript tests executed in tool runtime; Node/browser execution not verified. Reproduce: node tests/aep-shadow-v02.test.js. No Codex, no change to A/B/C/D or main. MER V7/V9 research candidates only; no automatic ranking authorization.

```json
{
  "tests": 16,
  "actual_catalog_rows": 1516,
  "actual_catalog_eligible": 0,
  "development": {
    "n": 100,
    "seed": 20261207,
    "results": [
      {
        "name": "v01",
        "weights": {
          "target": 0.55,
          "transition": 0.25,
          "uncertainty": 0.15,
          "preference": 0.05
        },
        "waypoint": 0.105493,
        "endpoint": 0.11462,
        "max_jump": 0.225565,
        "width": 0.295224,
        "preference": 0.528511,
        "complete": 1
      },
      {
        "name": "target_heavy",
        "weights": {
          "target": 0.7,
          "transition": 0.15,
          "uncertainty": 0.1,
          "preference": 0.05
        },
        "waypoint": 0.101211,
        "endpoint": 0.112277,
        "max_jump": 0.23073,
        "width": 0.312642,
        "preference": 0.524944,
        "complete": 1
      },
      {
        "name": "smooth",
        "weights": {
          "target": 0.4,
          "transition": 0.4,
          "uncertainty": 0.15,
          "preference": 0.05
        },
        "waypoint": 0.111403,
        "endpoint": 0.128182,
        "max_jump": 0.214934,
        "width": 0.297181,
        "preference": 0.533718,
        "complete": 1
      },
      {
        "name": "uncertainty",
        "weights": {
          "target": 0.4,
          "transition": 0.2,
          "uncertainty": 0.35,
          "preference": 0.05
        },
        "waypoint": 0.136947,
        "endpoint": 0.167533,
        "max_jump": 0.273657,
        "width": 0.221378,
        "preference": 0.52202,
        "complete": 1
      },
      {
        "name": "preference",
        "weights": {
          "target": 0.4,
          "transition": 0.25,
          "uncertainty": 0.15,
          "preference": 0.2
        },
        "waypoint": 0.141921,
        "endpoint": 0.164037,
        "max_jump": 0.271449,
        "width": 0.299835,
        "preference": 0.701551,
        "complete": 1
      },
      {
        "name": "balanced",
        "weights": {
          "target": 0.45,
          "transition": 0.3,
          "uncertainty": 0.2,
          "preference": 0.05
        },
        "waypoint": 0.113113,
        "endpoint": 0.129538,
        "max_jump": 0.22934,
        "width": 0.27711,
        "preference": 0.529387,
        "complete": 1
      }
    ]
  },
  "evaluation": {
    "n": 100,
    "seed": 98431,
    "results": [
      {
        "name": "v01",
        "weights": {
          "target": 0.55,
          "transition": 0.25,
          "uncertainty": 0.15,
          "preference": 0.05
        },
        "waypoint": 0.113362,
        "endpoint": 0.130238,
        "max_jump": 0.237101,
        "width": 0.292502,
        "preference": 0.567066,
        "complete": 1
      },
      {
        "name": "target_heavy",
        "weights": {
          "target": 0.7,
          "transition": 0.15,
          "uncertainty": 0.1,
          "preference": 0.05
        },
        "waypoint": 0.106687,
        "endpoint": 0.117675,
        "max_jump": 0.243759,
        "width": 0.311022,
        "preference": 0.56281,
        "complete": 1
      },
      {
        "name": "smooth",
        "weights": {
          "target": 0.4,
          "transition": 0.4,
          "uncertainty": 0.15,
          "preference": 0.05
        },
        "waypoint": 0.120989,
        "endpoint": 0.14265,
        "max_jump": 0.224959,
        "width": 0.287881,
        "preference": 0.573358,
        "complete": 1
      },
      {
        "name": "uncertainty",
        "weights": {
          "target": 0.4,
          "transition": 0.2,
          "uncertainty": 0.35,
          "preference": 0.05
        },
        "waypoint": 0.145124,
        "endpoint": 0.16674,
        "max_jump": 0.277442,
        "width": 0.216276,
        "preference": 0.558179,
        "complete": 1
      },
      {
        "name": "preference",
        "weights": {
          "target": 0.4,
          "transition": 0.25,
          "uncertainty": 0.15,
          "preference": 0.2
        },
        "waypoint": 0.143653,
        "endpoint": 0.162378,
        "max_jump": 0.266458,
        "width": 0.303076,
        "preference": 0.726068,
        "complete": 1
      },
      {
        "name": "balanced",
        "weights": {
          "target": 0.45,
          "transition": 0.3,
          "uncertainty": 0.2,
          "preference": 0.05
        },
        "waypoint": 0.121285,
        "endpoint": 0.140525,
        "max_jump": 0.23836,
        "width": 0.269408,
        "preference": 0.566733,
        "complete": 1
      }
    ]
  },
  "oracle": {
    "n": 24,
    "exact_matches": 24,
    "mean_absolute_cost_gap": 7.401486830834377e-17,
    "max_absolute_cost_gap": 4.440892098500626e-16
  }
}
```
