'use strict';

const { Pool } = require('pg');
const config = require('../config');

// A single shared connection pool for the whole process. Every repository goes
// through `query` so we have one place that owns SQL execution against Postgres.
const pool = new Pool({ connectionString: config.databaseUrl });

pool.on('error', (err) => {
  // A pooled client emitted an error while idle. Log it; the pool will recycle
  // the client. We don't crash the process over a transient idle-client error.
  // eslint-disable-next-line no-console
  console.error('Unexpected error on idle Postgres client', err);
});

/**
 * Run a parameterized query. `params` values are sent separately from the SQL
 * text, so callers must use $1, $2, ... placeholders — never string interpolation.
 * @param {string} text
 * @param {Array<any>} [params]
 */
function query(text, params) {
  return pool.query(text, params);
}

module.exports = { pool, query };
