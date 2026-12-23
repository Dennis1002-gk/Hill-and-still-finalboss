const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const handler = require('../api/research-pilot.js');
const intake = require('../research/pilot-intake-core.js');

test('shared study is closed by default and only allocates after consent and a browser cookie', async t => {
  const original = process.env;
  const origin = 'https://study.example';
  process.env = {
    ...original,
    HS_PILOT23_ENABLED: 'false',
    HS_PILOT23_SHARED_ENABLED: 'true',
    HS_PILOT23_SHARED_MODE: 'randomized',
    HS_PILOT23_SHARED_CAPACITY: '8',
    HS_PILOT23_STUDY_ORIGIN: origin,
    HS_PILOT_SUPABASE_URL: 'https://mockproject.supabase.co',
    HS_PILOT_SERVER_KEY: 'synthetic-only',
  };
  t.after(() => { process.env = original; });
  let simulated = { arm: 'B' };
  const upstream = t.mock.method(globalThis, 'fetch', async () => ({
    ok: true, json: async () => simulated
  }));
  async function call(body, headers = { origin }, method = 'POST') {
    const res = {
      headers: {},
      setHeader(name, value) { this.headers[name] = value; },
      status(code) { this.code = code; return this; },
      json(result) { this.result = result; }
    };
    await handler({ method, body, headers }, res);
    return res;
  }
  const prepare = { action: 'prepare_shared', consent: true, notice: intake.notice };
  const attempt = '022e1b35-e10d-44b4-a79c-a95db653af79';
  const enroll = { ...prepare, action: 'enroll_shared', attempt };
  assert.deepEqual((await call(null, {}, 'GET')).result, { open: false });
  assert.equal((await call(prepare)).code, 503);
  assert.equal(upstream.mock.callCount(), 0);
  process.env.HS_PILOT23_ENABLED = 'true';
  assert.deepEqual((await call(null, {}, 'GET')).result, { open: true });
  assert.equal((await call(prepare, { origin: 'https://else.example' })).code, 403);
  assert.equal((await call({ ...prepare, consent: false })).code, 400);
  assert.equal((await call(enroll)).code, 400);
  assert.equal(upstream.mock.callCount(), 0);
  const ready = await call(prepare);
  assert.equal(ready.code, 200);
  const header = ready.headers['Set-Cookie'];
  assert.match(header, /; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=/);
  const cookie = header.split(';')[0];
  const token = cookie.slice(cookie.indexOf('=') + 1);
  assert.match(token, /^[a-f0-9]{64}$/);
  assert.equal((await call(prepare, { origin, cookie })).headers['Set-Cookie'], undefined);
  assert.equal((await call(enroll, { origin, cookie })).result.arm, 'B');
  const [url, options] = upstream.mock.calls[0].arguments;
  assert.ok(url.endsWith('/hs_pilot23_enroll_shared'));
  assert.deepEqual(JSON.parse(options.body), {
    p_hash: crypto.createHash('sha256').update(token).digest('hex'),
    p_consent: true, p_notice: intake.notice, p_capacity: 8, p_attempt: attempt, p_guided_arm: null
  });
  simulated = { full: true };
  assert.equal((await call(enroll, { origin, cookie })).code, 409);
  simulated = { saved: true, receipt: 'synthetic' };
  const ratings = {
    action: 'finish_shared', attempt, protocol: intake.protocol, notice: intake.notice, consent: true, arm: 'B',
    preStress: 5, postStress: 3, preEnergy: 3, postEnergy: 4, satisfaction: 5, goalAchievement: 4,
    elapsedSeconds: 120, exposure: 'completed', interruptions: 0, algorithm: '2.3.0', catalog: 'fb41016-1040'
  };
  assert.equal(intake.validateShared(ratings), true);
  assert.equal(intake.validate(ratings), false);
  assert.equal((await call(ratings, { origin, cookie })).result.saved, true);
  assert.ok(!upstream.mock.calls.at(-1).arguments[1].body.includes(token));
  process.env.HS_PILOT23_SHARED_MODE = 'guided';
  assert.deepEqual((await call(null, {}, 'GET')).result, { open: true, guided: true });
  assert.equal((await call(enroll, { origin, cookie })).code, 400);
  assert.equal((await call({ ...enroll, guidedArm: 'X' }, { origin, cookie })).code, 400);
  simulated = { arm: 'C' };
  assert.equal((await call({ ...enroll, guidedArm: 'C' }, { origin, cookie })).result.arm, 'C');
  assert.equal(JSON.parse(upstream.mock.calls.at(-1).arguments[1].body).p_guided_arm, 'C');
  process.env.HS_PILOT23_SHARED_ENABLED = 'false';
  assert.deepEqual((await call(null, {}, 'GET')).result, { open: false });
  assert.equal((await call(ratings, { origin, cookie })).code, 503);
  assert.equal(upstream.mock.callCount(), 4);
});
