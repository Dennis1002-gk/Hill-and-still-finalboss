/* Audit initial availability across the actual Discover form, using the real catalog. */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
global.window = global;
global.localStorage = { getItem() { return null; } };
for (const file of [
  'ai/recommender.js', 'data/sounds.js', 'data/listening-catalog.js',
  'data/playback-links.js', 'playback.js', 'ai/discovery-v24.js'
]) require(path.join(root, file));

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
function options(id) {
  const select = html.match(new RegExp(`<select id="${id}"[^>]*>([\\s\\S]*?)</select>`));
  const values = select && [...select[1].matchAll(/<option value="([^"]+)"/g)].map(match => match[1]);
  if (!values?.length) throw new Error(`No options found for ${id}`);
  return values;
}
function range(id) {
  const input = html.match(new RegExp(`<input id="${id}"[^>]*>`))?.[0];
  const min = Number(input?.match(/\bmin="(\d+)"/)?.[1]);
  const max = Number(input?.match(/\bmax="(\d+)"/)?.[1]);
  const step = Number(input?.match(/\bstep="([^"]+)"/)?.[1] ?? 1);
  if (!Number.isInteger(min) || !Number.isInteger(max) || max < min || step !== 1) {
    throw new Error(`Expected an integer range with step 1 for ${id}`);
  }
  return Array.from({ length: max - min + 1 }, (_, i) => min + i);
}
const form = {
  moods: options('mood'), goals: options('goal'), genres: options('genre'),
  stresses: range('stress'), energies: range('energy'),
};
const args = {
  engine: HSRecommender,
  sounds: SOUNDS,
  activeIds: HS_LISTENING_CATALOG.map(row => row[0]),
  sourcesFor: HSPlayback.sourcesFor,
  hasSource(id) {
    const source = HSPlayback.sourcesFor(id);
    return Boolean(source?.youtube || source?.spotify);
  },
  allowReference: true,
};
const empty = () => ({ strict: 0, exactWithReferences: 0, anyWithReferences: 0 });
const emptyByGoal = Object.fromEntries(form.goals.map(goal => [goal, empty()]));
const totalEmpty = empty();
let profiles = 0;

// Genre affects preference and ordering. The ranked "any" pool already applies the
// state and goal gates. Reapply exactGenre to measure whether each strict pool is empty.
for (const goal of form.goals) {
  for (const mood of form.moods) {
    for (const stress of form.stresses) {
      for (const energy of form.energies) {
        const user = { goal, mood, stress, energy, genre: 'any' };
        const { items } = HSDiscovery.rankForDiscovery({ ...args, user });
        const strict = items.filter(item => item.discovery.quality > 0);
        for (const genre of form.genres) {
          profiles++;
          const matches = item => HSDiscovery.exactGenre(item.sound, { genre });
          const misses = {
            strict: !strict.some(matches),
            exactWithReferences: !items.some(matches),
            anyWithReferences: items.length === 0,
          };
          for (const [mode, missing] of Object.entries(misses)) {
            if (!missing) continue;
            emptyByGoal[goal][mode]++;
            totalEmpty[mode]++;
          }
        }
      }
    }
  }
}
console.log(JSON.stringify({ form, profiles, totalEmpty, emptyByGoal }, null, 2));
