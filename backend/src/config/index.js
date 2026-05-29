'use strict';

// Loads environment variables once and exposes them as a typed config object.
// Loading dotenv here (rather than in server.js) means any module that imports
// config — including standalone scripts like migrate/seed and the test suite —
// gets a fully populated environment.
require('dotenv').config();

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const config = {
  port: parseInt(process.env.PORT, 10) || 4000,
  databaseUrl: required('DATABASE_URL'),
  jwt: {
    secret: required('JWT_SECRET'),
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },
  superAdmin: {
    email: required('SUPER_ADMIN_EMAIL'),
    password: required('SUPER_ADMIN_PASSWORD'),
  },
  // Explicit allow-list for the future frontend dev servers (never "*").
  corsOrigins: [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
  ],
};

module.exports = config;
