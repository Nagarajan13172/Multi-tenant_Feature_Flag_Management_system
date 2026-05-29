'use strict';

const { createApp } = require('./app');
const config = require('./config');
const { pool } = require('./db');
const { migrate } = require('./db/migrate');
const { seedSuperAdmin } = require('./db/seed');

const app = createApp();

/**
 * Startup sequence: ensure the schema exists, seed the static super admin, then
 * begin accepting requests. Run only when this file is the process entrypoint
 * (so importing the app for tests doesn't start a listener or touch the DB).
 */
async function start() {
  await migrate();
  const seed = await seedSuperAdmin();
  // eslint-disable-next-line no-console
  console.log(
    seed.created
      ? `Seeded super admin: ${config.superAdmin.email}`
      : `Super admin already present: ${config.superAdmin.email}`
  );

  const server = app.listen(config.port, () => {
    // eslint-disable-next-line no-console
    console.log(`Feature-flag backend listening on http://localhost:${config.port}`);
  });

  // Graceful shutdown so Docker / Ctrl-C closes the pool cleanly.
  const shutdown = async (signal) => {
    // eslint-disable-next-line no-console
    console.log(`\n${signal} received, shutting down...`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (require.main === module) {
  start().catch((err) => {
    // eslint-disable-next-line no-console
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { app, start };
