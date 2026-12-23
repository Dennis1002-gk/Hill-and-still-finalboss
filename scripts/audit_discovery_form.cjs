/* Audit initial availability across the actual Discover form, using the real catalog. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const parameters = process.argv.slice(2);
const showBatches = parameters.includes('--batches');
const root = path.resolve(parameters.find(value => !value.startsWith('--')) || path.join(__dirname, '..'));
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
function auditBatches() {
  const engine = HSDiscovery;
  const totals = { profiles: 0, nextAvailable: 0, nextUnavailable: 0, duplicateTracks: 0, directChecks: 0 };
  const firstSizes = Array(6).fill(0);
  const nextSizes = Array(6).fill(0);
  const byGoal = {};
  const shortExamples = [];
  const exhaustedExamples = [];
  // Every integer slider value is counted. Current scoring and gates use stress
  // only at thresholds 7 and 8, so reuse each equivalent group.
  const stressGroups = [form.stresses.filter(value => value < 7),
    form.stresses.filter(value => value === 7), form.stresses.filter(value => value >= 8)];
  const ids = rows => rows.map(row => row.sound.id);
  for (const goal of form.goals) {
    const summary = byGoal[goal] = { profiles: 0, fullFirst: 0, anyNext: 0, fullNext: 0 };
    for (const mood of form.moods) for (const genre of form.genres) for (const energy of form.energies) {
      for (const stresses of stressGroups.filter(group => group.length)) {
        const weight = stresses.length;
        const user = { mood, goal, genre, energy, stress: stresses[0] };
        const all = engine.rankForDiscovery({ ...args, user, allowRelated: true }).items;
        const exact = all.filter(row => row.discovery.exact);
        const strict = exact.filter(row => row.discovery.quality > 0);
        // Mirrors the public app's initial order, which stops at the first nonempty pool.
        const pool = strict.length ? strict : exact.length ? exact : all;
        const first = engine.planBatch(pool);
        const seenKeys = first.items.map(row => engine.identity(row.sound));
        const next = first.hasFresh ? engine.planBatch(pool, {
          current: first.items, seenIds: ids(first.items), seenKeys, trigger: 'refresh',
        }).items : [];
        totals.profiles += weight;
        summary.profiles += weight;
        firstSizes[first.items.length] += weight;
        nextSizes[next.length] += weight;
        if (next.length) totals.nextAvailable += weight;
        else totals.nextUnavailable += weight;
        summary.fullFirst += weight * Number(first.items.length === 5);
        summary.anyNext += weight * Number(next.length > 0);
        summary.fullNext += weight * Number(next.length === 5);
        const distinct = new Set([...seenKeys, ...next.map(row => engine.identity(row.sound))]);
        totals.duplicateTracks += weight * (first.items.length + next.length - distinct.size);
        if (first.items.length < 5 && shortExamples.length < 6) shortExamples.push({ user, count: first.items.length });
        if (!next.length && exhaustedExamples.length < 6) exhaustedExamples.push({ user, count: first.items.length });
        if (energy === 3 && stresses.includes(5)) {
          // At the actual default stress value, compare with independent direct ranking
          // in each mode until the app would stop. This also checks 0 versus 5 stress.
          const actualUser = { ...user, stress: 5 };
          for (const [allowReference, allowRelated] of [[false, false], [true, false], [true, true]]) {
            const direct = engine.rankForDiscovery({ ...args, user: actualUser, allowReference, allowRelated });
            const directPlan = engine.planBatch(direct.items);
            if (!directPlan.items.length && !allowRelated) continue;
            assert.deepEqual(ids(directPlan.items), ids(first.items));
            assert.equal(directPlan.hasFresh, first.hasFresh);
            totals.directChecks++;
            break;
          }
        }
      }
    }
  }
  assert.equal(totals.duplicateTracks, 0);
  return { form, totals, firstSizes, nextSizes, byGoal, shortExamples, exhaustedExamples };
}
if (showBatches) {
  console.log(JSON.stringify(auditBatches(), null, 2));
  process.exit(0);
}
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
