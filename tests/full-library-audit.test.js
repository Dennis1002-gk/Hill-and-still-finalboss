const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
global.window = global;
global.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
require('../ai/recommender.js');
require('../data/sounds.js');
require('../data/playback-links.js');
require('../data/listening-catalog.js');
require('../playback.js');

const songs = global.SOUNDS;
const previewSize = 1040;
const originalSize = 300;
assert.equal(songs.length, previewSize, 'the preview serves the 1,040 legacy tracks');
assert.deepEqual(songs.map(s => s.ID), Array.from({ length: previewSize }, (_, index) =>
  'S' + String(index + 1).padStart(3, '0')
), 'original and expanded legacy IDs must remain present and unique');
assert.ok(songs.every(s => s.Title && s.Artist && s.Country && s.Genre && s.Subgenre), 'identity and genre fields must be populated');
assert.ok(songs.every(s => Number.isInteger(s.BPM) && s.BPM > 0), 'provided BPM values must be numeric');
assert.ok(songs.every(s => Number.isInteger(s.Energy_1_5) && s.Energy_1_5 >= 1 && s.Energy_1_5 <= 5), 'Energy must be 1–5');
assert.ok(songs.slice(0, originalSize).every(s => s.Valence_0_1 === null), 'the original 300 missing valence values must stay null');
assert.ok(songs.slice(originalSize).every(s => Number.isFinite(s.Valence_0_1) &&
  s.Valence_0_1 >= 0 && s.Valence_0_1 <= 1), 'stored legacy valence must be in range');
assert.ok(songs.every(s => ['CALM','NEUTRAL','UPLIFTING','INTENSE','SAD'].includes(s.Mood)), 'Mood tags must use allowed values');
assert.ok(songs.every(s => ['RELAX','FOCUS','UPLIFT','RELEASE'].includes(s.Goal)), 'Goal tags must use allowed values');

const userA = { stress: 8, energy: 1, mood: 'restless', goal: 'calm', genre: 'ballad' };
const userB = { stress: 1, energy: 5, mood: 'positive', goal: 'energize', genre: 'rock' };
const a1 = HSRecommender.recommendByCondition(songs, userA, 'A').map(x => x.sound.id);
const a2 = HSRecommender.recommendByCondition(songs, userB, 'A').map(x => x.sound.id);
assert.deepEqual(a1, a2, 'A must be invariant to user input');
assert.equal(a1.length, 5);
assert.equal(HSRecommender.recommendByCondition(songs, userA, 'B').length, previewSize);
assert.ok(HSRecommender.recommendByCondition(songs, userA, 'C').length > 0);
assert.ok(HSRecommender.recommendByCondition(songs, userA, 'C').length < previewSize);
assert.equal(HSRecommender.recommendByCondition(songs, userA, 'D').length, 0);
assert.notDeepEqual(
  HSRecommender.recommendByCondition(songs, userA, 'C').slice(0,5).map(x => x.sound.id),
  HSRecommender.recommendByCondition(songs, userB, 'C').slice(0,5).map(x => x.sound.id),
  'C should respond to user state, goal and preference'
);
const audit = HSRecommender.auditData(songs);
assert.equal(audit.total, previewSize);
assert.equal(audit.uniqueIds, previewSize);
assert.equal(audit.missing.valence, originalSize);
const listening = global.HS_LISTENING_CATALOG;
const entries = new Map(listening.map(row => [row[0], row]));
const historicUnmapped = readFileSync(join(__dirname, '../data/v3/listening_unmapped.csv'), 'utf8')
  .split('\n').slice(1).filter(Boolean).map(row => row.split(',')[0]);
assert.equal(listening.length, 1524);
assert.equal(entries.size, 1524);
assert.equal(historicUnmapped.length, 32);
for (const oldId of historicUnmapped) {
  assert.ok(!entries.has(oldId), 'Archived IDs must remain distinct from current recordings');
  assert.ok(songs.some(song => song.ID === oldId), 'Archived IDs remain in the frozen research pool');
  assert.deepEqual(HSPlayback.sourcesFor(oldId), {});
}
assert.deepEqual(
  listening.filter(([id]) => Number(id.slice(1)) > 1516).map(([id]) => id).sort(),
  Array.from({ length: 40 }, (_, index) => 'S' + (1517 + index))
);
assert.match(entries.get('S1524')[2], /^SOOBIN/);
assert.equal(entries.get('S1314')[2], 'George Benson');
assert.equal(HSPlayback.sourcesFor('S1314').spotify, '0vB4Vd6PtkJSEnWsmqATnZ');
for (const id of ['S243', 'S406', 'S527', 'S1314']) {
  const [, title, artist] = entries.get(id);
  assert.equal(listening.filter(row => row[1] === title && row[2] === artist).length, 1);
}
const providerCounts = { spotify: 0, youtube: 0, both: 0 };
for (const [id, title, artist] of listening) {
  assert.ok(title && artist);
  const { spotify, youtube } = HSPlayback.sourcesFor(id);
  assert.ok(spotify || youtube, `track ${id} must have an embedded provider`);
  if (spotify) {
    assert.match(spotify, /^[A-Za-z0-9]{22}$/);
    providerCounts.spotify++;
  }
  if (youtube) {
    assert.match(youtube, /^[A-Za-z0-9_-]{11}$/);
    providerCounts.youtube++;
  }
  if (spotify && youtube) providerCounts.both++;
}
assert.equal(providerCounts.spotify + providerCounts.youtube - providerCounts.both, listening.length);
console.log('PASS: 1,040 recommendation tracks, 1,524 mapped listening tracks, and A/B/C/D behavior.');
console.log(providerCounts);
