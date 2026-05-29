'use strict';

const express = require('express');

const { authenticate, requireRole } = require('../middleware/auth.middleware');
const organizationRepository = require('../repositories/organization.repository');

const router = express.Router();

/**
 * GET /api/organizations/public
 * No auth. Returns [{ id, name }] only — intended to populate the future signup
 * dropdown. Deliberately exposes no other columns.
 */
router.get('/public', async (req, res, next) => {
  try {
    const orgs = await organizationRepository.findAllPublic();
    return res.json(orgs);
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/organizations  (super_admin only)
 * Body: { name } → creates an organization.
 */
router.post('/', authenticate, requireRole('super_admin'), async (req, res, next) => {
  try {
    const { name } = req.body || {};
    if (typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ error: 'name is required' });
    }

    let org;
    try {
      org = await organizationRepository.create(name.trim());
    } catch (err) {
      if (err && err.code === organizationRepository.UNIQUE_VIOLATION) {
        return res.status(409).json({ error: 'An organization with this name already exists' });
      }
      throw err;
    }
    return res.status(201).json(org);
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/organizations  (super_admin only) → list all organizations.
 */
router.get('/', authenticate, requireRole('super_admin'), async (req, res, next) => {
  try {
    const orgs = await organizationRepository.findAll();
    return res.json(orgs);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
