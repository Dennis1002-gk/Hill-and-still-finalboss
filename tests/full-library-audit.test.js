const assert = require('node:assert/strict');
global.window = global;
global.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
require('../ai/recommender.js');
require('../data/sounds.js');
require('../data/playback-links.js');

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
assert.equal(HSRecommender.recommendByCondition(songs, userA, 'C').length, previewSize);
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
const trackIds = new Set(songs.map(s => s.ID));
const providerCounts = { spotify: 0, youtube: 0, both: 0 };
for (const [id, { spotify, youtube }] of Object.entries(global.HS_PLAYBACK_LINKS)) {
  assert.ok(trackIds.has(id) && (spotify || youtube), `playback ID must belong to a preview track: ${id}`);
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
assert.deepEqual(providerCounts, { spotify: 727, youtube: 26, both: 26 });
console.log('PASS: 1,040-track preview, historical playback ID coverage and A/B/C/D behavior.');
