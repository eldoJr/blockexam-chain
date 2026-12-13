import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { type Api, ORIGIN, PASSWORD, inHours, startApi } from './helpers.ts';

let api: Api;
before(async () => {
  api = await startApi();
});
after(() => api.close());

describe('auth', () => {
  it('requires a session for protected routes', async () => {
    const res = await api.client().get('/papers');
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'unauthorized');
  });

  it('signs in with password then one-time code, and logout ends the session', async () => {
    const c = api.client();
    const wrong = await c.post('/auth/login', { email: 'registrar@test.dev', password: 'nope' });
    assert.equal(wrong.status, 401);
    assert.equal(wrong.body.error.message, 'Email or password is incorrect');

    const login = await c.post('/auth/login', { email: 'registrar@test.dev', password: PASSWORD });
    assert.equal(login.status, 200);
    assert.match(login.body.devCode, /^\d{6}$/);
    assert.match(login.body.emailHint, /^re•+@test\.dev$/);

    const badCode = await c.post('/auth/verify', { challengeId: login.body.challengeId, code: login.body.devCode === '000000' ? '111111' : '000000' });
    assert.equal(badCode.status, 401);

    const ok = await c.post('/auth/verify', { challengeId: login.body.challengeId, code: login.body.devCode });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.user.role, 'registrar');
    const cookie = ok.headers.get('set-cookie') ?? '';
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Strict/i);

    const reuse = await c.post('/auth/verify', { challengeId: login.body.challengeId, code: login.body.devCode });
    assert.equal(reuse.status, 401, 'a code works once');

    assert.equal((await c.get('/auth/me')).body.user.email, 'registrar@test.dev');
    assert.equal((await c.post('/auth/logout')).status, 204);
    assert.equal((await c.get('/auth/me')).status, 401);
  });

  it('locks an account after 5 failed passwords and raises an alert', async () => {
    const c = api.client();
    for (let i = 0; i < 5; i++) await c.post('/auth/login', { email: 'auditor@test.dev', password: 'wrong' });
    const blocked = await c.post('/auth/login', { email: 'auditor@test.dev', password: PASSWORD });
    assert.equal(blocked.status, 423);
    const alerts = api.s.alerts.list('open');
    assert.ok(alerts.some((a) => a.title === 'Repeated failed sign-ins' && a.severity === 'high'));
    api.clock.advance(16 * 60_000); // lock expires
  });

  it('refuses state-changing requests from other origins', async () => {
    const res = await api.client().post('/auth/login', { email: 'x@test.dev', password: 'x' }, { origin: 'https://evil.example' });
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, 'bad_origin');
  });
});

describe('paper lifecycle', () => {
  let paperId = '';
  let unlockAt = '';

  it('only registrars and admins can create papers', async () => {
    const examiner = await api.client().signIn('examiner');
    const res = await examiner.post('/papers', { code: 'MATH-201', subject: 'Calculus I', questions: 10, difficulty: 'Easy', unlockAt: inHours(api.clock, 24) });
    assert.equal(res.status, 403);
  });

  it('validates input', async () => {
    const reg = await api.client().signIn('registrar');
    const res = await reg.post('/papers', { code: 'nope', subject: 'Astrology', questions: 1000, difficulty: 'Easy', unlockAt: 'tomorrow' });
    assert.equal(res.status, 400);
    assert.deepEqual(res.body.error.details.map((d: { path: string }) => d.path).sort(), ['code', 'questions', 'subject', 'unlockAt']);

    const past = await reg.post('/papers', { code: 'MATH-201', subject: 'Calculus I', questions: 10, difficulty: 'Easy', unlockAt: inHours(api.clock, -1) });
    assert.equal(past.status, 400);
  });

  it('generates, encrypts, hashes, anchors and time-locks a paper', async () => {
    const reg = await api.client().signIn('registrar');
    unlockAt = inHours(api.clock, 48);
    const res = await reg.post('/papers', { code: 'math-201', subject: 'Calculus I', questions: 12, difficulty: 'Medium', unlockAt });
    assert.equal(res.status, 202);
    assert.equal(res.body.paper.code, 'MATH-201');
    assert.equal(res.body.paper.status, 'sealing');
    paperId = res.body.paper.id;
    await api.settle();

    const { body } = await reg.get(`/papers/${paperId}`);
    assert.equal(body.paper.status, 'sealed');
    assert.match(body.paper.contentHash, /^0x[0-9a-f]{64}$/);
    assert.ok(body.paper.chainBlock > 0);
    assert.equal('ciphertext' in body.paper, false, 'ciphertext is never sent to clients');

    const custody = await reg.get(`/papers/${paperId}/custody`);
    assert.deepEqual(custody.body.events.map((e: { stage: string }) => e.stage), ['Question generation', 'Encryption', 'Hash anchored', 'Time-lock armed', 'Release']);

    const verify = await reg.get(`/papers/${paperId}/verify`);
    assert.equal(verify.body.hashMatches, true);
    assert.equal(verify.body.unlockMatches, true);
    assert.equal(verify.body.unlocked, false);
    assert.deepEqual(verify.body.shards, { available: 5, threshold: 3, total: 5 });

    const dup = await reg.post('/papers', { code: 'MATH-201', subject: 'Calculus I', questions: 10, difficulty: 'Easy', unlockAt });
    assert.equal(dup.status, 409);
  });

  it('nobody can open it before the time-lock, and the attempt raises a critical alert', async () => {
    const examiner = await api.client().signIn('examiner');
    const res = await examiner.post(`/papers/${paperId}/open`);
    assert.equal(res.status, 423);
    assert.equal(res.body.error.details.unlockAt, unlockAt);
    assert.ok(api.s.alerts.list('open').some((a) => a.severity === 'critical' && a.title === 'Early access attempt on sealed paper'));

    const admin = await api.client().signIn('admin');
    assert.equal((await admin.post(`/papers/${paperId}/open`)).status, 403, 'administrators cannot read papers at all');
  });

  it('opens after the time-lock, with the answer key only for examiners', async () => {
    api.clock.set(new Date(new Date(unlockAt).getTime() + 1000));
    await api.s.scheduler.runOnce();
    const examiner = await api.client().signIn('examiner');
    assert.equal((await examiner.get(`/papers/${paperId}`)).body.paper.status, 'released');

    const ex = await examiner.post(`/papers/${paperId}/open`);
    assert.equal(ex.status, 200);
    assert.equal(ex.body.questions.length, 12);
    assert.equal(typeof ex.body.questions[0].answer, 'number');
    assert.equal(ex.body.questions[0].options.length, 4);

    const inv = await (await api.client().signIn('invigilator')).post(`/papers/${paperId}/open`);
    assert.equal(inv.status, 200);
    assert.equal('answer' in inv.body.questions[0], false, 'invigilators get questions without answers');
    assert.equal(inv.body.access.accessCount, 2, 'every open is recorded on chain');

    const auditor = await api.client().signIn('auditor');
    assert.equal((await auditor.post(`/papers/${paperId}/open`)).status, 403);
  });

  it('revoking destroys the key shards so the paper can never be opened', async () => {
    const reg = await api.client().signIn('registrar');
    const res = await reg.post(`/papers/${paperId}/revoke`, { reason: 'Suspected leak at a centre' });
    assert.equal(res.status, 200);
    assert.equal(res.body.paper.status, 'revoked');
    assert.equal((await reg.get(`/papers/${paperId}/verify`)).body.shards.available, 0);
    assert.equal((await reg.post(`/papers/${paperId}/open`)).status, 410);
  });
});

describe('audit, alerts, overview and health', () => {
  it('audit log is intact, searchable, exportable and anchored', async () => {
    const auditor = await api.client().signIn('auditor');
    await api.s.audit.anchor();
    const v = await auditor.get('/audit/verify');
    assert.equal(v.body.ok, true);
    assert.ok(v.body.lastAnchor.blockNumber > 0);

    const denied = await auditor.get('/audit?outcome=denied&limit=5');
    assert.ok(denied.body.items.length > 0);
    assert.ok(denied.body.items.every((e: { outcome: string }) => e.outcome === 'denied'));

    const search = await auditor.get('/audit?q=MATH-201');
    assert.ok(search.body.items.every((e: { target: string }) => e.target === 'MATH-201'));

    const proof = await auditor.get(`/audit/${search.body.items[0].id}`);
    assert.equal(proof.body.hashValid, true);
    assert.equal(proof.body.chainIntact, true);

    const csv = await auditor.get('/audit/export.csv');
    assert.match(String(csv.body), /^seq,time,category/);

    const examiner = await api.client().signIn('examiner');
    assert.equal((await examiner.get('/audit')).status, 403);
  });

  it('alerts can be acknowledged', async () => {
    const reg = await api.client().signIn('registrar');
    const list = await reg.get('/alerts?filter=open');
    assert.ok(list.body.open.critical >= 1);
    const id = list.body.items[0].id;
    const ack = await reg.post(`/alerts/${id}/ack`);
    assert.equal(ack.body.alert.acknowledged, true);
  });

  it('overview and health report real state', async () => {
    const reg = await api.client().signIn('registrar');
    const o = await reg.get('/overview');
    assert.equal(o.status, 200);
    assert.equal(o.body.access.preRelease, 0, 'no paper was ever opened before its unlock time');
    assert.ok(o.body.access.earlyAttemptsBlocked >= 1);
    assert.equal(o.body.series.length, 14);
    assert.equal(o.body.posture.audit.ok, true);

    const hres = await reg.get('/system/health');
    assert.equal(hres.body.chain.verified.ok, true);
    assert.ok(hres.body.services.length >= 5);
    assert.equal(new URL(ORIGIN).port, '5173');
  });
});
