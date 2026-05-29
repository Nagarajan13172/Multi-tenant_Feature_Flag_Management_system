'use strict';

const {
  api,
  config,
  resetDatabase,
  closePool,
  superAdminToken,
  createOrg,
} = require('./helpers');

beforeAll(resetDatabase);
afterAll(closePool);

describe('Super admin auth + organizations', () => {
  test('super admin logs in with static env credentials', async () => {
    const res = await api.post('/api/auth/super-admin/login').send({
      email: config.superAdmin.email,
      password: config.superAdmin.password,
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.role).toBe('super_admin');
  });

  test('super admin login with wrong password → 401', async () => {
    const res = await api.post('/api/auth/super-admin/login').send({
      email: config.superAdmin.email,
      password: 'wrong-password',
    });
    expect(res.status).toBe(401);
  });

  test('super admin can create an organization', async () => {
    const token = await superAdminToken();
    const res = await api
      .post('/api/organizations')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Acme Inc' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'Acme Inc' });
    expect(res.body.id).toEqual(expect.any(Number));
  });

  test('duplicate organization name → 409', async () => {
    const token = await superAdminToken();
    await createOrg(token, 'DupOrg');
    const res = await api
      .post('/api/organizations')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'DupOrg' });
    expect(res.status).toBe(409);
  });

  test('creating an org without a token → 401', async () => {
    const res = await api.post('/api/organizations').send({ name: 'NoAuthOrg' });
    expect(res.status).toBe(401);
  });

  test('GET /api/organizations lists all (super admin only)', async () => {
    const token = await superAdminToken();
    const res = await api
      .get('/api/organizations')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('GET /api/organizations/public exposes only id + name, no auth', async () => {
    const token = await superAdminToken();
    await createOrg(token, 'PublicOrg');
    const res = await api.get('/api/organizations/public');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    const found = res.body.find((o) => o.name === 'PublicOrg');
    expect(found).toBeDefined();
    expect(Object.keys(found).sort()).toEqual(['id', 'name']);
  });
});

describe('Org admin signup + login', () => {
  test('admin signup creates an org_admin and returns a JWT', async () => {
    const token = await superAdminToken();
    const org = await createOrg(token, 'SignupOrg');

    const res = await api.post('/api/auth/admin/signup').send({
      email: 'admin@signuporg.com',
      password: 'password123',
      organizationId: org.id,
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({
      email: 'admin@signuporg.com',
      role: 'org_admin',
      organizationId: org.id,
    });
  });

  test('duplicate email on signup → 409', async () => {
    const token = await superAdminToken();
    const org = await createOrg(token, 'DupEmailOrg');
    await api.post('/api/auth/admin/signup').send({
      email: 'dup@org.com',
      password: 'password123',
      organizationId: org.id,
    });
    const res = await api.post('/api/auth/admin/signup').send({
      email: 'dup@org.com',
      password: 'password123',
      organizationId: org.id,
    });
    expect(res.status).toBe(409);
  });

  test('signup with a non-existent organization → 400', async () => {
    const res = await api.post('/api/auth/admin/signup').send({
      email: 'orphan@org.com',
      password: 'password123',
      organizationId: 999999,
    });
    expect(res.status).toBe(400);
  });

  test('signup with too-short password → 400', async () => {
    const token = await superAdminToken();
    const org = await createOrg(token, 'ShortPwOrg');
    const res = await api.post('/api/auth/admin/signup').send({
      email: 'shortpw@org.com',
      password: 'short',
      organizationId: org.id,
    });
    expect(res.status).toBe(400);
  });

  test('admin can log in after signing up', async () => {
    const token = await superAdminToken();
    const org = await createOrg(token, 'LoginOrg');
    await api.post('/api/auth/admin/signup').send({
      email: 'login@org.com',
      password: 'password123',
      organizationId: org.id,
    });

    const res = await api.post('/api/auth/admin/login').send({
      email: 'login@org.com',
      password: 'password123',
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.organizationId).toBe(org.id);
  });

  test('login with wrong password → 401 (generic)', async () => {
    const token = await superAdminToken();
    const org = await createOrg(token, 'WrongPwOrg');
    await api.post('/api/auth/admin/signup').send({
      email: 'wrongpw@org.com',
      password: 'password123',
      organizationId: org.id,
    });
    const res = await api.post('/api/auth/admin/login').send({
      email: 'wrongpw@org.com',
      password: 'not-the-password',
    });
    expect(res.status).toBe(401);
  });

  test('login as unknown user → 401 (generic)', async () => {
    const res = await api.post('/api/auth/admin/login').send({
      email: 'nobody@nowhere.com',
      password: 'password123',
    });
    expect(res.status).toBe(401);
  });
});
