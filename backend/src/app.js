'use strict';

const express = require('express');
const cors = require('cors');

const config = require('./config');
const authRoutes = require('./routes/auth.routes');
const organizationRoutes = require('./routes/organization.routes');
const flagRoutes = require('./routes/flag.routes');

/**
 * Build and return the configured Express app WITHOUT starting a listener.
 * Keeping app construction separate from server start lets Supertest exercise
 * the app in-process during tests. server.js owns the listen() call.
 */
function createApp() {
  const app = express();

  // Explicit CORS allow-list for the future frontend dev origins (never "*").
  app.use(
    cors({
      origin(origin, callback) {
        // Allow non-browser clients (curl, Supertest) that send no Origin.
        if (!origin || config.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin not allowed by CORS: ${origin}`));
      },
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json());

  // Lightweight liveness probe (used by Docker/ops; not a product feature).
  app.get('/health', (req, res) => res.json({ status: 'ok' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/organizations', organizationRoutes);
  app.use('/api/flags', flagRoutes);

  // 404 for unmatched routes.
  app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Centralized error handler. CORS rejections surface as 403; everything else
  // is a generic 500 (we never leak internal error details to clients).
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err && /Origin not allowed by CORS/.test(err.message)) {
      return res.status(403).json({ error: 'Origin not allowed by CORS' });
    }
    // eslint-disable-next-line no-console
    console.error('Unhandled error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };
