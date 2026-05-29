'use strict';

const { query } = require('../db');

const UNIQUE_VIOLATION = '23505';

/** Find a user by email (returns the full row incl. password_hash) or null. */
async function findByEmail(email) {
  const { rows } = await query(
    `SELECT id, email, password_hash, role, organization_id, created_at
       FROM users
      WHERE email = $1`,
    [email]
  );
  return rows[0] || null;
}

/**
 * Create a user. Throws a pg error with code 23505 on duplicate email.
 * organizationId may be null (e.g. the super admin).
 */
async function create({ email, passwordHash, role, organizationId }) {
  const { rows } = await query(
    `INSERT INTO users (email, password_hash, role, organization_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id, email, role, organization_id, created_at`,
    [email, passwordHash, role, organizationId ?? null]
  );
  return rows[0];
}

module.exports = { findByEmail, create, UNIQUE_VIOLATION };
