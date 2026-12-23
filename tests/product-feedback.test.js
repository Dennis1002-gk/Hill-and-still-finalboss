const { test, after } = require('node:test');
const assert = require('node:assert/strict');

const origin = 'https://hill-and-still-listen.hummingazure.chatgpt.site';
const id = '862e1133-c0bb-4c12-8adb-8d0c723717c5';
const valid = { requestId: id, goalFit: 4, satisfaction: 5 };
const upstreamFetch = global.fetch;
let handler;
global.Deno = {
  serve(callback) { handler = callback; },
  env: { get(key) { return key === 'SUPABASE_URL' ? 'https://fixture.supabase.co' : 'test-server-only'; } },
};
require('../supabase/functions/product-feedback/index.ts');
after(() => { global.fetch = upstreamFetch; delete global.Deno; });

const request = (body, attributes = {}) => new Request(origin + '/feedback', {
  method: 'POST',
  headers: { origin, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
  ...attributes,
});

test('public feedback validation and persistence response', async () => {
  const calls = [];
  let nextResult = 'saved';
  global.fetch = async (url, options) => {
    calls.push({ url, data: JSON.parse(options.body) });
    return Response.json(nextResult);
  };
  try {
    const options = await handler(new Request(origin + '/feedback', { method: 'OPTIONS', headers: { origin } }));
    assert.equal(options.status, 204);
    assert.equal(options.headers.get('access-control-allow-origin'), origin);
    assert.equal((await handler(request(valid, { headers: { origin: 'https://other.example' } }))).status, 403);
    assert.equal((await handler(request({ ...valid, postStress: 8 }))).status, 400);
    assert.equal((await handler(request({ ...valid, goalFit: '4' }))).status, 400);
    assert.equal((await handler(request({ ...valid, satisfaction: 6 }))).status, 400);
    assert.equal((await handler(request({ ...valid, extra: 'a'.repeat(512) }))).status, 413);
    assert.equal(calls.length, 0);
    const success = await handler(request(valid));
    assert.deepEqual(await success.json(), { saved: true });
    assert.deepEqual(calls[0].data, { p_request: id, p_goal_fit: 4, p_satisfaction: 5 });
    nextResult = 'limit';
    assert.equal((await handler(request(valid))).status, 429);
    nextResult = 'conflict';
    assert.equal((await handler(request(valid))).status, 409);
  } finally { global.fetch = upstreamFetch; }
});
