'use strict';

const { query } = require('../db');

const UNIQUE_VIOLATION = '23505';

/**
 * IMPORTANT — tenant isolation invariant:
 * Every function in this module takes `organizationId` as its first argument and
 * scopes the SQL by it. Callers (routes) must pass the organization_id taken
 * from the verified JWT, never from the request body or URL. Mutations match on
 * BOTH the flag id AND organization_id, so a flag belonging to another org is
 * indistinguishable from a non-existent flag (the row simply isn't returned).
 */

/** Create a flag for an org. Throws pg 23505 if (org, feature_key) already exists. */
async function create(organizationId, featureKey, enabled) {
  const { rows } = await query(
    `INSERT INTO feature_flags (organization_id, feature_key, enabled)
     VALUES ($1, $2, $3)
     RETURNING id, organization_id, feature_key, enabled, updated_at`,
    [organizationId, featureKey, enabled]
  );
  return rows[0];
}

/** List all flags for one org, newest activity first. */
async function findAllByOrg(organizationId) {
  const { rows } = await query(
    `SELECT id, organization_id, feature_key, enabled, updated_at
       FROM feature_flags
      WHERE organization_id = $1
      ORDER BY feature_key ASC`,
    [organizationId]
  );
  return rows;
}

/**
 * Update a flag's enabled state, scoped to the org. Returns the updated row, or
 * null if no flag with that id exists *within this org* (caller returns 404).
 */
async function updateEnabled(organizationId, id, enabled) {
  const { rows } = await query(
    `UPDATE feature_flags
        SET enabled = $1, updated_at = now()
      WHERE id = $2 AND organization_id = $3
      RETURNING id, organization_id, feature_key, enabled, updated_at`,
    [enabled, id, organizationId]
  );
  return rows[0] || null;
}

/**
 * Delete a flag, scoped to the org. Returns the deleted row, or null if no flag
 * with that id exists *within this org* (caller returns 404).
 */
async function deleteById(organizationId, id) {
  const { rows } = await query(
    `DELETE FROM feature_flags
      WHERE id = $1 AND organization_id = $2
      RETURNING id`,
    [id, organizationId]
  );
  return rows[0] || null;
}

/**
 * Public check used by end users / the future SDK. Returns the boolean enabled
 * state for (org, feature_key), or false when no such flag exists for that org.
 */
async function isEnabled(organizationId, featureKey) {
  const { rows } = await query(
    `SELECT enabled
       FROM feature_flags
      WHERE organization_id = $1 AND feature_key = $2`,
    [organizationId, featureKey]
  );
  return rows.length > 0 ? rows[0].enabled : false;
}

module.exports = {
  create,
  findAllByOrg,
  updateEnabled,
  deleteById,
  isEnabled,
  UNIQUE_VIOLATION,
};
