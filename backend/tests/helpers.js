'use strict';

const supertest = require('supertest');

const { createApp } = require('../src/app');
const config = require('../src/config');
const { pool, query } = require('../src/db');
const { migrate } = require('../src/db/migrate');
const { seedSuperAdmin } = require('../src/db/seed');

// One app + one pool per test file (Jest isolates module state per file).
const app = createApp();
const api = supertest(app);

/** Migrate, wipe all data, and re-seed the super admin → clean known state. */
async function resetDatabase() {
  await migrate();
  await query('TRUNCATE feature_flags, users, organizations RESTART IDENTITY CASCADE');
  await seedSuperAdmin();
}

async function closePool() {
  await pool.end();
}

/** Log in as the seeded super admin and return its JWT. */
async function superAdminToken() {
  const res = await api.post('/api/auth/super-admin/login').send({
    email: config.superAdmin.email,
    password: config.superAdmin.password,
  });
  return res.body.token;
}

/** Create an org (as super admin) and return its row. */
async function createOrg(token, name) {
  const res = await api
    .post('/api/organizations')
    .set('Authorization', `Bearer ${token}`)
    .send({ name });
  return res.body;
}

/** Sign up an org_admin for an org and return { token, user }. */
async function signupAdmin(email, password, organizationId) {
  const res = await api
    .post('/api/auth/admin/signup')
    .send({ email, password, organizationId });
  return res.body;
}

module.exports = {
  app,
  api,
  config,
  resetDatabase,
  closePool,
  superAdminToken,
  createOrg,
  signupAdmin,
};
