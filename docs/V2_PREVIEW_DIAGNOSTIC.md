# V2 diagnostic on the 1,040-track preview

Snapshot `29091f1bf133c5bf18e0e795206c37452930ff61`. Ran actual V2 recommender from pinned GitHub blob against pinned preview metadata; 360 deterministic synthetic input cases (5 mood/stress/energy combinations × 6 goals × 12 genre choices). No real listener or playback; metadata may be unverified. Repeated artist means exact full normalized credit, not overlapping collaborators. Low preference means V2's own preference score <60, not independently measured dislike. No AEP comparison because no strict-eligible VA library.

```json
{
  "sourceRef": "29091f1bf133c5bf18e0e795206c37452930ff61",
  "engineBlob": "677cf405a3810b8d4d18c2a72849bc5d434a699b",
  "catalogBlob": "e4fdd3001f05f7849f91645464b8fac31286a8de",
  "trackCount": 1040,
  "caseCount": 360,
  "slots": 1800,
  "distinctRecommendedTracks": 391,
  "duplicateIdSlots": 0,
  "repeatExactArtistSlots": 75,
  "casesWithRepeatExactArtist": 73,
  "identicalEnergizeUpliftPairs": 60,
  "totalEnergizeUpliftPairs": 60,
  "lowPreferenceSlots": 6,
  "preferenceSpecifiedSlots": 1650,
  "casesAllLowPreference": 0,
  "byGenre": {
    "any": {
      "cases": 30,
      "lowPrefSlots": 0,
      "repeatCases": 2
    },
    "ballad": {
      "cases": 30,
      "lowPrefSlots": 0,
      "repeatCases": 10
    },
    "pop": {
      "cases": 30,
      "lowPrefSlots": 0,
      "repeatCases": 4
    },
    "rap": {
      "cases": 30,
      "lowPrefSlots": 0,
      "repeatCases": 2
    },
    "rock": {
      "cases": 30,
      "lowPrefSlots": 0,
      "repeatCases": 3
    },
    "electronic": {
      "cases": 30,
      "lowPrefSlots": 0,
      "repeatCases": 4
    },
    "instrumental": {
      "cases": 30,
      "lowPrefSlots": 0,
      "repeatCases": 5
    },
    "nature": {
      "cases": 30,
      "lowPrefSlots": 0,
      "repeatCases": 2
    },
    "rnb": {
      "cases": 30,
      "lowPrefSlots": 0,
      "repeatCases": 2
    },
    "jazz": {
      "cases": 30,
      "lowPrefSlots": 6,
      "repeatCases": 22
    },
    "country": {
      "cases": 30,
      "lowPrefSlots": 0,
      "repeatCases": 6
    },
    "indie": {
      "cases": 30,
      "lowPrefSlots": 0,
      "repeatCases": 11
    }
  },
  "mostFrequent": [
    [
      "S556",
      30
    ],
    [
      "S567",
      30
    ],
    [
      "S588",
      30
    ],
    [
      "S005",
      25
    ],
    [
      "S095",
      25
    ],
    [
      "S009",
      19
    ],
    [
      "S975",
      16
    ],
    [
      "S956",
      16
    ],
    [
      "S965",
      16
    ],
    [
      "S985",
      16
    ]
  ],
  "example": [
    {
      "id": "S095",
      "title": "Open Eye Signal",
      "genre": "ambient",
      "artist": "Jon Hopkins",
      "score": 87.4,
      "breakdown": {
        "stateFit": 61.9,
        "goalFit": 99.6,
        "preferenceFit": 96,
        "weights": {
          "state": 0.3,
          "goal": 0.45,
          "preference": 0.25
        }
      }
    },
    {
      "id": "S556",
      "title": "Sprinter",
      "genre": "ambient",
      "artist": "Dave, Central Cee",
      "score": 87.3,
      "breakdown": {
        "stateFit": 61.9,
        "goalFit": 99.4,
        "preferenceFit": 96,
        "weights": {
          "state": 0.3,
          "goal": 0.45,
          "preference": 0.25
        }
      }
    },
    {
      "id": "S975",
      "title": "At My Worst",
      "genre": "ambient",
      "artist": "Pink Sweat$",
      "score": 87.3,
      "breakdown": {
        "stateFit": 68.5,
        "goalFit": 95,
        "preferenceFit": 96,
        "weights": {
          "state": 0.3,
          "goal": 0.45,
          "preference": 0.25
        }
      }
    },
    {
      "id": "S567",
      "title": "Piece of My Heart (feat. Brent Faiyaz)",
      "genre": "ambient",
      "artist": "Wizkid, Brent Faiyaz",
      "score": 87.2,
      "breakdown": {
        "stateFit": 61.9,
        "goalFit": 99.3,
        "preferenceFit": 96,
        "weights": {
          "state": 0.3,
          "goal": 0.45,
          "preference": 0.25
        }
      }
    },
    {
      "id": "S588",
      "title": "Soweto (with Don Toliver, Rema & Tempoe)",
      "genre": "ambient",
      "artist": "Victony, Rema, Tempoe, Don Toliver",
      "score": 87,
      "breakdown": {
        "stateFit": 61.9,
        "goalFit": 98.7,
        "preferenceFit": 96,
        "weights": {
          "state": 0.3,
          "goal": 0.45,
          "preference": 0.25
        }
      }
    }
  ]
}
```

Preserve old research conditions; distinguish energize and uplift in a new protocol only. Results indicate technical ranking behavior, not psychological outcomes.
