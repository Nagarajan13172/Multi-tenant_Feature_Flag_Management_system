'use strict';

const { query } = require('../db');

// Postgres unique-violation error code. Surfaced so routes can map it to 409.
const UNIQUE_VIOLATION = '23505';

/** Create an organization. Throws a pg error with code 23505 on duplicate name. */
async function create(name) {
  const { rows } = await query(
    'INSERT INTO organizations (name) VALUES ($1) RETURNING id, name, created_at',
    [name]
  );
  return rows[0];
}

/** List all organizations (super-admin view), newest first. */
async function findAll() {
  const { rows } = await query(
    'SELECT id, name, created_at FROM organizations ORDER BY id ASC'
  );
  return rows;
}

/** Public listing: id + name only, for the future signup dropdown. */
async function findAllPublic() {
  const { rows } = await query(
    'SELECT id, name FROM organizations ORDER BY name ASC'
  );
  return rows;
}

/** Look up a single organization by id (used to validate signup payloads). */
async function findById(id) {
  const { rows } = await query(
    'SELECT id, name, created_at FROM organizations WHERE id = $1',
    [id]
  );
  return rows[0] || null;
}

module.exports = { create, findAll, findAllPublic, findById, UNIQUE_VIOLATION };
