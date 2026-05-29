'use strict';

const express = require('express');
const crypto = require('crypto');

const config = require('../config');
const { signToken } = require('../utils/token');
const { hashPassword, verifyPassword } = require('../utils/password');
const userRepository = require('../repositories/user.repository');
const organizationRepository = require('../repositories/organization.repository');

const router = express.Router();

// --- small body validators (run before any DB access) ---
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LEN = 8;

function isValidEmail(v) {
  return typeof v === 'string' && EMAIL_RE.test(v.trim());
}
function isValidPassword(v) {
  return typeof v === 'string' && v.length >= MIN_PASSWORD_LEN;
}

/** Constant-time string comparison to avoid leaking equality via timing. */
function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

/**
 * POST /api/auth/super-admin/login
 * Checks the static credentials from env. On success, issues a JWT for the
 * seeded super_admin user (organizationId is null).
 */
router.post('/super-admin/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!isValidEmail(email) || typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({ error: 'email and password are required' });
    }

    const emailOk = safeEqual(email.trim().toLowerCase(), config.superAdmin.email.toLowerCase());
    const passwordOk = safeEqual(password, config.superAdmin.password);
    if (!emailOk || !passwordOk) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Issue a token tied to the seeded super_admin row so userId is real.
    const user = await userRepository.findByEmail(config.superAdmin.email);
    if (!user) {
      // Seed should have created this; treat as a server-side problem.
      return res.status(500).json({ error: 'Super admin is not provisioned' });
    }

    const token = signToken({ userId: user.id, role: 'super_admin', organizationId: null });
    return res.json({ token, user: { id: user.id, email: user.email, role: 'super_admin' } });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/auth/admin/signup
 * Body: { email, password, organizationId }
 * Creates an org_admin attached to an existing organization, returns a JWT.
 */
router.post('/admin/signup', async (req, res, next) => {
  try {
    const { email, password, organizationId } = req.body || {};

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'A valid email is required' });
    }
    if (!isValidPassword(password)) {
      return res
        .status(400)
        .json({ error: `Password must be at least ${MIN_PASSWORD_LEN} characters` });
    }
    if (!Number.isInteger(organizationId)) {
      return res.status(400).json({ error: 'organizationId (integer) is required' });
    }

    const org = await organizationRepository.findById(organizationId);
    if (!org) {
      return res.status(400).json({ error: 'organization does not exist' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await hashPassword(password);

    let user;
    try {
      user = await userRepository.create({
        email: normalizedEmail,
        passwordHash,
        role: 'org_admin',
        organizationId,
      });
    } catch (err) {
      if (err && err.code === userRepository.UNIQUE_VIOLATION) {
        return res.status(409).json({ error: 'An account with this email already exists' });
      }
      throw err;
    }

    const token = signToken({
      userId: user.id,
      role: user.role,
      organizationId: user.organization_id,
    });
    return res.status(201).json({
      token,
      user: { id: user.id, email: user.email, role: user.role, organizationId: user.organization_id },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/auth/admin/login
 * Body: { email, password } → returns a JWT carrying the user's role + org.
 * Unknown user or wrong password both return a generic 401.
 */
router.post('/admin/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!isValidEmail(email) || typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({ error: 'email and password are required' });
    }

    const user = await userRepository.findByEmail(email.trim().toLowerCase());
    // Always run a comparison even when the user is unknown to keep timing
    // similar, then return the same generic error in both cases.
    const fakeHash = '$2b$10$0000000000000000000000000000000000000000000000000000';
    const ok = await verifyPassword(password, user ? user.password_hash : fakeHash);
    if (!user || !ok) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = signToken({
      userId: user.id,
      role: user.role,
      organizationId: user.organization_id,
    });
    return res.json({
      token,
      user: { id: user.id, email: user.email, role: user.role, organizationId: user.organization_id },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
