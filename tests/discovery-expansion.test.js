const assert = require('node:assert/strict');
const test = require('node:test');

global.window = global;
global.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
for (const path of [
  'ai/recommender.js', 'data/sounds.js', 'data/listening-catalog.js',
  'data/playback-links.js', 'playback.js', 'ai/discovery-v24.js'
]) require('../' + path);

const discovery = global.HSDiscovery;
const sourcesFor = id => global.HSPlayback.sourcesFor(id);
const args = {
  engine: global.HSRecommender,
  sounds: global.SOUNDS,
  activeIds: global.HS_LISTENING_CATALOG.map(row => row[0]),
  sourcesFor,
  hasSource: id => Boolean(sourcesFor(id)?.youtube || sourcesFor(id)?.spotify),
  user: { mood: 'neutral', goal: 'calm', genre: 'country', stress: 5, energy: 3 },
};

test('a full alternate batch can be replaced by explicitly requested exact references', () => {
  const related = discovery.rankForDiscovery({ ...args, allowRelated: true });
  const current = discovery.planBatch(related.items).items;
  const seenIds = current.map(row => row.sound.id);
  const seenKeys = current.map(row => discovery.identity(row.sound));
  assert.equal(current.length, 5);
  assert.ok(current.every(row => !row.discovery.exact && !row.discovery.reference));
  assert.ok(discovery.canOfferReference(related, current, { seenIds, seenKeys }));

  const both = discovery.rankForDiscovery({ ...args, allowRelated: true, allowReference: true });
  const next = discovery.planBatch(both.items, { current, seenIds, seenKeys, trigger: 'reference_expand' }).items;
  assert.equal(next.length, 5);
  assert.ok(next.every(row => row.discovery.exact && row.discovery.reference));
  assert.ok(next.every(row => discovery.referenceEvidence(row.sound, sourcesFor)));
  assert.ok(!discovery.canOfferReference(related, current, {
    seenIds: [...seenIds, ...related.exactReferences.map(row => row.sound.id)], seenKeys,
  }));

  const [onlyReference] = related.exactReferences;
  const restricted = both.items.filter(row => !row.discovery.exact || row.sound.id === onlyReference.sound.id);
  const partial = discovery.planBatch(restricted, { current, seenIds, seenKeys, trigger: 'reference_expand' }).items;
  assert.equal(partial.length, 5);
  assert.equal(partial[0].sound.id, onlyReference.sound.id);
  assert.deepEqual(partial.slice(1).map(row => row.sound.id), seenIds.slice(0, 4));
});

test('empty refresh applies normal retention filters to existing items', () => {
  const ranked = discovery.rankForDiscovery({ ...args, allowRelated: true });
  const current = discovery.planBatch(ranked.items).items;
  const [first, second] = current;
  const next = discovery.planBatch([first, second], {
    current: [first, first, second], seenIds: [first.sound.id, second.sound.id], trigger: 'refresh', limit: 1,
  }).items;
  assert.deepEqual(next.map(row => row.sound.id), [first.sound.id]);
});

test('explicit indie subgenres recover a strict release batch without admitting untagged pop or rock', () => {
  const user = { ...args.user, goal: 'release', genre: 'indie' };
  const ranked = discovery.rankForDiscovery({ ...args, user });
  const { items } = discovery.planBatch(ranked.items);
  assert.ok(items.some(row => ['S204', 'S208', 'S293'].includes(row.sound.id)));
  for (const item of items) {
    assert.ok(item.discovery.exact && item.discovery.quality > 0 && !item.discovery.reference);
    assert.ok(item.sound.canonicalGenre === 'indie' || /\bindie[ -](pop|rock|folk)\b/i.test(item.sound.subgenre));
    assert.equal(item.sound.goal, 'RELEASE');
  }
  const byId = new Map(args.engine.normalizeLibrary(args.sounds).map(track => [track.id, track]));
  assert.ok(discovery.exactGenre(byId.get('S001'), user));
  assert.ok(!discovery.exactGenre(byId.get('S109'), user));
  assert.ok(!discovery.exactGenre(byId.get('S098'), user));
});
