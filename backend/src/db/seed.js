'use strict';

const { pool } = require('./index');
const config = require('../config');
const { hashPassword } = require('../utils/password');
const userRepository = require('../repositories/user.repository');

/**
 * Ensure the static super admin from env exists. Idempotent: if a user with the
 * configured email already exists we leave it untouched (we do NOT overwrite the
 * stored hash on every boot). The super admin has no organization_id — it is the
 * host account that creates organizations.
 */
async function seedSuperAdmin() {
  const existing = await userRepository.findByEmail(config.superAdmin.email);
  if (existing) {
    return { created: false };
  }

  const passwordHash = await hashPassword(config.superAdmin.password);
  await userRepository.create({
    email: config.superAdmin.email,
    passwordHash,
    role: 'super_admin',
    organizationId: null,
  });
  return { created: true };
}

module.exports = { seedSuperAdmin };

// Allow running directly: `node src/db/seed.js` (used by `npm run seed`).
if (require.main === module) {
  seedSuperAdmin()
    .then((result) => {
      // eslint-disable-next-line no-console
      console.log(
        result.created
          ? `Seeded super admin: ${config.superAdmin.email}`
          : `Super admin already present: ${config.superAdmin.email}`
      );
      return pool.end();
    })
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.error('Seeding failed:', err);
      process.exit(1);
    });
}
