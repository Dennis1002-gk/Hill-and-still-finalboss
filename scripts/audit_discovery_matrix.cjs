/* Real catalog / synthetic profiles. */
global.window = global;
global.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
for (const file of [
  'ai/recommender.js', 'data/sounds.js', 'data/listening-catalog.js',
  'data/playback-links.js', 'playback.js', 'ai/discovery-v24.js'
]) require('../' + file);

const engine = HSRecommender;
const discovery = HSDiscovery;
const sounds = SOUNDS;
const normalized = engine.normalizeLibrary(sounds);
const activeIds = HS_LISTENING_CATALOG.map(row => row[0]);
const hasSource = id => {
  const source = HSPlayback.sourcesFor(id);
  return Boolean(source?.youtube || source?.spotify);
};
const base = { engine, sounds, activeIds, hasSource, sourcesFor: HSPlayback.sourcesFor };

const moods = ['neutral', 'low', 'tense', 'positive', 'restless'];
const goals = ['calm', 'focus', 'energize', 'uplift', 'release', 'maintain'];
const genres = ['any', 'ballad', 'pop', 'rap', 'rock', 'electronic', 'instrumental',
  'nature', 'rnb', 'jazz', 'country', 'indie'];
const modes = [
  ['strict', false, false], ['reference', true, false], ['combined', true, true]
];
const coverage = Object.fromEntries(modes.map(([mode]) => [mode, { full: 0, short: 0, empty: 0 }]));
const violations = {
  goalGate: 0, unauthorizedGenre: 0, duplicateIdentity: 0, unauthorizedReference: 0, missingPlaybackSource: 0
};
let profiles = 0;

for (const mood of moods) {
  for (const goal of goals) {
    for (const genre of genres) {
      const user = { mood, goal, genre, stress: 5, energy: 3 };
      profiles++;
      for (const [mode, allowReference, allowRelated] of modes) {
        const rank = discovery.rankForDiscovery({ ...base, user, allowReference, allowRelated });
        const { items } = discovery.planBatch(rank.items);
        coverage[mode][items.length === 0 ? 'empty' : items.length === 5 ? 'full' : 'short']++;
        violations.duplicateIdentity += items.length - new Set(items.map(x => discovery.identity(x.sound))).size;
        for (const item of items) {
          if (!engine.goalEligibility(item.sound, user).eligible || item.goalFit < 75) violations.goalGate++;
          if (!allowRelated && !item.discovery.exact) violations.unauthorizedGenre++;
          if (!allowReference && item.discovery.reference) violations.unauthorizedReference++;
          if (!hasSource(item.sound.id)) violations.missingPlaybackSource++;
        }
      }
    }
  }
}
console.log(JSON.stringify({
  version: discovery.version,
  recommendationRows: normalized.length,
  listeningRows: activeIds.length,
  missingValence: normalized.filter(sound => sound.valence === null).length,
  profiles, modeRuns: profiles * modes.length, coverage, violations,
  limit: 'Real catalog with synthetic profiles and existing metadata gates. Source IDs were checked without live playback.'
}, null, 2));
if (Object.values(violations).some(count => count > 0)) process.exitCode = 1;
