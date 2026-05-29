'use strict';

const {
  api,
  resetDatabase,
  closePool,
  superAdminToken,
  createOrg,
  signupAdmin,
} = require('./helpers');

// Two organizations, each with its own admin and its own flag. The whole point
// of the system: Org A must never be able to read or mutate Org B's data.
let orgA;
let orgB;
let tokenA;
let tokenB;
let flagBId; // a flag that belongs to Org B

beforeAll(async () => {
  await resetDatabase();
  const superToken = await superAdminToken();

  orgA = await createOrg(superToken, 'Org A');
  orgB = await createOrg(superToken, 'Org B');

  tokenA = (await signupAdmin('admin@orga.com', 'password123', orgA.id)).token;
  tokenB = (await signupAdmin('admin@orgb.com', 'password123', orgB.id)).token;

  // Each org creates a flag.
  await api
    .post('/api/flags')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ feature_key: 'secret-flag', enabled: true });

  const flagB = await api
    .post('/api/flags')
    .set('Authorization', `Bearer ${tokenB}`)
    .send({ feature_key: 'secret-flag', enabled: true });
  flagBId = flagB.body.id;
});

afterAll(closePool);

describe('Tenant isolation', () => {
  test('the same feature_key is allowed across different orgs', async () => {
    // Both orgs successfully created a flag named "secret-flag" in beforeAll.
    expect(flagBId).toEqual(expect.any(Number));
  });

  test("Org A's flag list never contains Org B's flags", async () => {
    const res = await api
      .get('/api/flags')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body.every((f) => f.organization_id === orgA.id)).toBe(true);
    expect(res.body.find((f) => f.id === flagBId)).toBeUndefined();
  });

  test("Org A PATCHing Org B's flag → 404 (not 403, no existence leak)", async () => {
    const res = await api
      .patch(`/api/flags/${flagBId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ enabled: false });
    expect(res.status).toBe(404);
  });

  test("Org A DELETEing Org B's flag → 404", async () => {
    const res = await api
      .delete(`/api/flags/${flagBId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(404);
  });

  test("Org B's flag is untouched after Org A's attempts", async () => {
    const res = await api
      .get('/api/flags')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(200);
    const flag = res.body.find((f) => f.id === flagBId);
    expect(flag).toBeDefined();
    // Still enabled === true; the PATCH attempt by Org A must not have applied.
    expect(flag.enabled).toBe(true);
  });

  test('an org_admin cannot forge organization_id via the request body', async () => {
    // Even if Org A sends organization_id for Org B, the server ignores it and
    // creates the flag under Org A (taken from the token).
    const res = await api
      .post('/api/flags')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ feature_key: 'forge-attempt', enabled: true, organization_id: orgB.id });
    expect(res.status).toBe(201);
    expect(res.body.organization_id).toBe(orgA.id);
  });
});
