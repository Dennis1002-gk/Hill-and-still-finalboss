#!/usr/bin/env node
/* Read-only strict Discover evidence queue. */
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
global.window = global;
const runtimeFiles = [
  'ai/recommender.js', 'data/sounds.js', 'data/listening-catalog.js',
  'data/playback-links.js', 'playback.js', 'ai/discovery-v24.js'
];
for (const file of runtimeFiles) require(path.join(root, file));

const locatorFile = 'docs/results/valence_62_locator_review_2026-12-10.json';
const readinessFile = 'docs/results/work_catalog_readiness_2026-12-10.json';
const locators = require(path.join(root, locatorFile));
const readiness = require(path.join(root, readinessFile));
const engine = HSRecommender;
const discovery = HSDiscovery;
const active = new Set(HS_LISTENING_CATALOG.map(([id]) => id));
const byId = new Map(locators.rows.map(row => [row.id, row]));
const reportedConflicts = new Set(readiness.valence_locator_check.within_id_valence_difference_gt_0_0005);
const genres = ['ballad', 'pop', 'rap', 'rock', 'electronic', 'instrumental',
  'nature', 'rnb', 'jazz', 'country', 'indie'];
const queue = [];

for (const track of engine.normalizeLibrary(SOUNDS)) {
  const source = HSPlayback.sourcesFor(track.id);
  if (!active.has(track.id) || !source || (!source.youtube && !source.spotify) ||
      !['HIGH', 'MEDIUM'].includes(track.confidence) || track.valence !== null ||
      track.energy === null) continue;
  const goals = [
    { name: 'uplift', minimumEnergy: 1 }, { name: 'energize', minimumEnergy: 4 }
  ].filter(({ name, minimumEnergy }) => track.energy >= minimumEnergy &&
    engine.goalEligibility(track, { goal: name }).reason === 'positive_valence_missing_or_low')
    .map(({ name }) => name);
  if (!goals.length) continue;

  const locator = byId.get(track.id);
  if (locator && locator.spotify !== source.spotify) {
    throw new Error('Evidence locator has a stale recording mapping for ' + track.id);
  }
  const conflicts = [];
  if (reportedConflicts.has(track.id)) conflicts.push('PREVIOUSLY_REPORTED_WITHIN_ID_VALENCE_DIFFERENCE_GT_0_0005');
  if (locator?.priorConsistency === 'CONFLICT_REVIEW') conflicts.push('PREVIOUS_SOURCE_CONFLICT_REVIEW');
  const exactGenres = genres.filter(genre => discovery.exactGenre(track, { genre }));
  queue.push({
    id: track.id, title: track.title, artist: track.artist,
    currentConfidence: track.confidence, currentGenre: track.canonicalGenre, currentSubgenre: track.subgenre,
    mappedProviders: Object.keys(source).sort(),
    conditionalGoals: goals, exactGenres,
    specificGoalGenrePairs: goals.flatMap(goal => exactGenres.map(genre => goal + '/' + genre)),
    provenance: {
      status: conflicts.length ? 'CONFLICT_REVIEW' : locator ? 'HISTORICAL_LOCATOR_RIGHTS_HELD' : 'NO_PINNED_MAPPED_VALENCE_LOCATOR',
      priorConsistency: locator?.priorConsistency ?? null,
      conflicts,
      locatorCount: locator?.locators?.length ?? 0,
    },
  });
}

// Give each known-locator, conflict-free row that opens a new goal/genre review pair the first chance.
// Greedy coverage is for sequencing evidence work only. It makes no claim about a future Valence.
const tierOrder = {
  HISTORICAL_LOCATOR_RIGHTS_HELD: 0, CONFLICT_REVIEW: 1, NO_PINNED_MAPPED_VALENCE_LOCATOR: 2,
};
const remaining = [...queue];
const prioritized = [];
const reviewedPairs = new Set();
while (remaining.length) {
  function uncovered(row) {
    return row.specificGoalGenrePairs.filter(pair => !reviewedPairs.has(pair));
  }
  remaining.sort((a, b) => tierOrder[a.provenance.status] - tierOrder[b.provenance.status] ||
    uncovered(b).length - uncovered(a).length ||
    b.conditionalGoals.length - a.conditionalGoals.length ||
    a.id.localeCompare(b.id, 'en', { numeric: true }));
  const next = remaining.shift();
  const newPairs = uncovered(next);
  newPairs.forEach(pair => reviewedPairs.add(pair));
  prioritized.push({ priority: prioritized.length + 1, additionalPairsInReviewOrder: newPairs, ...next });
}

const countBy = key => Object.fromEntries([...new Set(queue.flatMap(key))].sort().map(value =>
  [value, queue.filter(row => key(row).includes(value)).length]));
const report = {
  inputs: Object.fromEntries([...runtimeFiles, locatorFile, readinessFile].map(file => [
    file, createHash('sha256').update(readFileSync(path.join(root, file))).digest('hex'),
  ])),
  sourceVersion: discovery.version,
  scope: 'Mapped HIGH/MEDIUM tracks lacking Valence that pass non-Valence metadata preconditions. This is a verification queue.',
  ordering: 'Previously located rows without recorded conflict first, then held conflicts, then rows without locators. Within each tier, prioritize combinations without another earlier review candidate.',
  limitations: 'A structural match does not predict an evidence value, goal fit for a specific user, live playback, or listener benefit. No source values were read or imported.',
  evidenceNeeded: [
    'Match exact edition and audio segment to the existing provider recording ID.',
    'Document permission and citation for the independently acquired evidence.',
    'Provide time-aligned Valence or a validated calibration to the engine scale, with method and uncertainty.',
    'Review positive-goal eligibility and conflicting evidence independently before any catalog change.',
  ],
  counts: {
    total: queue.length,
    byGoal: countBy(row => row.conditionalGoals),
    byProvenance: countBy(row => [row.provenance.status]),
    bySpecificGoalGenrePair: countBy(row => row.specificGoalGenrePairs),
  },
  rows: prioritized,
};
console.log(JSON.stringify(report, null, 2));
