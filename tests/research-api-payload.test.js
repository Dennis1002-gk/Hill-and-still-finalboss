const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const handler = require('../api/research-pilot.js');
const intake = require('../research/pilot-intake-core.js');

test('pilot sends only protocol fields and a hashed invitation', async (t) => {
  process.env.HS_PILOT_SUPABASE_URL = 'https://mockproject.supabase.co';
  process.env.HS_PILOT_SERVER_KEY = 'synthetic-test-key';
  const requested = t.mock.method(globalThis, 'fetch', async () => ({
    ok: true, json: async () => ({ saved: true, receipt: 'test-receipt' })
  }));
  const token = 'a'.repeat(64);
  const fields = {
    protocol: intake.protocol, notice: intake.notice, consent: true, arm: 'D',
    preStress: 3, postStress: 2, preEnergy: 3, postEnergy: 4,
    goalAchievement: 4, satisfaction: 4, elapsedSeconds: 120,
    exposure: 'completed', interruptions: 0, algorithm: '2.3.0', catalog: 'fb41016-1040'
  };
  const response = {
    code: 0, setHeader() {}, status(code) { this.code = code; return this; }, json() {}
  };
  const body = { token, action: 'finish', ...fields, unrelatedFormField: 'synthetic extra' };
  process.env.HS_PILOT23_ENABLED = 'false';
  await handler({ method: 'POST', body }, response);
  assert.equal(response.code, 503);
  assert.equal(requested.mock.callCount(), 0);

  process.env.HS_PILOT23_ENABLED = 'true';
  await handler({ method: 'POST', body }, response);
  assert.equal(response.code, 200);
  assert.equal(requested.mock.callCount(), 1);
  const [, options] = requested.mock.calls[0].arguments;
  assert.deepEqual(JSON.parse(options.body), {
    p_hash: crypto.createHash('sha256').update(token).digest('hex'),
    p: fields
  });
});
