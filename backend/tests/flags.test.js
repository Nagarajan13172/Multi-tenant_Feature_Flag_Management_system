'use strict';

const {
  api,
  resetDatabase,
  closePool,
  superAdminToken,
  createOrg,
  signupAdmin,
} = require('./helpers');

let adminToken;
let orgId;

beforeAll(async () => {
  await resetDatabase();
  const superToken = await superAdminToken();
  const org = await createOrg(superToken, 'FlagOrg');
  orgId = org.id;
  const admin = await signupAdmin('flagadmin@org.com', 'password123', orgId);
  adminToken = admin.token;
});

afterAll(closePool);

const auth = () => ({ Authorization: `Bearer ${adminToken}` });

describe('Flag CRUD (org_admin)', () => {
  test('create a flag', async () => {
    const res = await api
      .post('/api/flags')
      .set(auth())
      .send({ feature_key: 'new-dashboard', enabled: true });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      feature_key: 'new-dashboard',
      enabled: true,
      organization_id: orgId,
    });
  });

  test('feature_key defaults enabled to false when omitted', async () => {
    const res = await api
      .post('/api/flags')
      .set(auth())
      .send({ feature_key: 'beta-feature' });
    expect(res.status).toBe(201);
    expect(res.body.enabled).toBe(false);
  });

  test('duplicate feature_key within the same org → 409', async () => {
    await api.post('/api/flags').set(auth()).send({ feature_key: 'dup-key' });
    const res = await api
      .post('/api/flags')
      .set(auth())
      .send({ feature_key: 'dup-key' });
    expect(res.status).toBe(409);
  });

  test('list returns only this org\'s flags', async () => {
    const res = await api.get('/api/flags').set(auth());
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.every((f) => f.organization_id === orgId)).toBe(true);
  });

  test('PATCH toggles enabled', async () => {
    const created = await api
      .post('/api/flags')
      .set(auth())
      .send({ feature_key: 'toggle-me', enabled: false });
    const res = await api
      .patch(`/api/flags/${created.body.id}`)
      .set(auth())
      .send({ enabled: true });
    expect(res.status).toBe(200);
    expect(res.body.enabled).toBe(true);
  });

  test('PATCH with non-boolean enabled → 400', async () => {
    const created = await api
      .post('/api/flags')
      .set(auth())
      .send({ feature_key: 'bad-patch' });
    const res = await api
      .patch(`/api/flags/${created.body.id}`)
      .set(auth())
      .send({ enabled: 'yes' });
    expect(res.status).toBe(400);
  });

  test('PATCH a non-existent flag → 404', async () => {
    const res = await api
      .patch('/api/flags/999999')
      .set(auth())
      .send({ enabled: true });
    expect(res.status).toBe(404);
  });

  test('DELETE removes a flag', async () => {
    const created = await api
      .post('/api/flags')
      .set(auth())
      .send({ feature_key: 'delete-me' });
    const del = await api.delete(`/api/flags/${created.body.id}`).set(auth());
    expect(del.status).toBe(204);

    const list = await api.get('/api/flags').set(auth());
    expect(list.body.find((f) => f.id === created.body.id)).toBeUndefined();
  });

  test('DELETE a non-existent flag → 404', async () => {
    const res = await api.delete('/api/flags/999999').set(auth());
    expect(res.status).toBe(404);
  });

  test('flag routes reject missing token → 401', async () => {
    const res = await api.get('/api/flags');
    expect(res.status).toBe(401);
  });

  test('flag routes reject super_admin role → 403', async () => {
    const superToken = await superAdminToken();
    const res = await api
      .get('/api/flags')
      .set('Authorization', `Bearer ${superToken}`);
    expect(res.status).toBe(403);
  });
});

describe('Public flag check (no auth)', () => {
  test('returns the enabled state for an existing flag', async () => {
    await api
      .post('/api/flags')
      .set(auth())
      .send({ feature_key: 'public-on', enabled: true });
    const res = await api
      .post('/api/flags/check')
      .send({ organizationId: orgId, feature_key: 'public-on' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ enabled: true });
  });

  test('returns { enabled: false } for an unknown flag', async () => {
    const res = await api
      .post('/api/flags/check')
      .send({ organizationId: orgId, feature_key: 'does-not-exist' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ enabled: false });
  });

  test('returns { enabled: false } for an unknown org', async () => {
    const res = await api
      .post('/api/flags/check')
      .send({ organizationId: 999999, feature_key: 'public-on' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ enabled: false });
  });
});
