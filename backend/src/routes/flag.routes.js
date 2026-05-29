'use strict';

const express = require('express');

const { authenticate, requireRole } = require('../middleware/auth.middleware');
const flagRepository = require('../repositories/flag.repository');

const router = express.Router();

/**
 * POST /api/flags  (org_admin only)
 * Body: { feature_key, enabled }
 * organization_id is taken from the token — never the body.
 */
router.post('/', authenticate, requireRole('org_admin'), async (req, res, next) => {
  try {
    const organizationId = req.user.organizationId; // from JWT, authoritative
    const { feature_key: featureKey, enabled } = req.body || {};

    if (typeof featureKey !== 'string' || featureKey.trim().length === 0) {
      return res.status(400).json({ error: 'feature_key is required' });
    }
    if (enabled !== undefined && typeof enabled !== 'boolean') {
      return res.status(400).json({ error: 'enabled must be a boolean' });
    }

    let flag;
    try {
      flag = await flagRepository.create(organizationId, featureKey.trim(), enabled === true);
    } catch (err) {
      if (err && err.code === flagRepository.UNIQUE_VIOLATION) {
        return res
          .status(409)
          .json({ error: 'A flag with this feature_key already exists for your organization' });
      }
      throw err;
    }
    return res.status(201).json(flag);
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/flags  (org_admin only) → flags for the caller's org only.
 */
router.get('/', authenticate, requireRole('org_admin'), async (req, res, next) => {
  try {
    const organizationId = req.user.organizationId; // from JWT
    const flags = await flagRepository.findAllByOrg(organizationId);
    return res.json(flags);
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/flags/:id  (org_admin only)
 * Body: { enabled }. The update is scoped to (id AND caller's org). If no row
 * matches — including when the flag belongs to a different org — return 404.
 * We never reveal that a flag exists under another organization.
 */
router.patch('/:id', authenticate, requireRole('org_admin'), async (req, res, next) => {
  try {
    const organizationId = req.user.organizationId; // from JWT
    const id = Number.parseInt(req.params.id, 10);
    const { enabled } = req.body || {};

    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Invalid flag id' });
    }
    if (typeof enabled !== 'boolean') {
      return res.status(400).json({ error: 'enabled (boolean) is required' });
    }

    const updated = await flagRepository.updateEnabled(organizationId, id, enabled);
    if (!updated) {
      return res.status(404).json({ error: 'Flag not found' });
    }
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/flags/:id  (org_admin only)
 * Scoped to (id AND caller's org). 404 if no row matches in this org.
 */
router.delete('/:id', authenticate, requireRole('org_admin'), async (req, res, next) => {
  try {
    const organizationId = req.user.organizationId; // from JWT
    const id = Number.parseInt(req.params.id, 10);

    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Invalid flag id' });
    }

    const deleted = await flagRepository.deleteById(organizationId, id);
    if (!deleted) {
      return res.status(404).json({ error: 'Flag not found' });
    }
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/flags/check  (no auth)
 * Body: { organizationId, feature_key } → { enabled: boolean }
 * This is the public lookup: organizationId is supplied explicitly because the
 * caller is an unauthenticated end user asking about a specific org. Unknown
 * (org, feature_key) returns { enabled: false } rather than an error.
 */
router.post('/check', async (req, res, next) => {
  try {
    const { organizationId, feature_key: featureKey } = req.body || {};

    if (!Number.isInteger(organizationId)) {
      return res.status(400).json({ error: 'organizationId (integer) is required' });
    }
    if (typeof featureKey !== 'string' || featureKey.trim().length === 0) {
      return res.status(400).json({ error: 'feature_key is required' });
    }

    const enabled = await flagRepository.isEnabled(organizationId, featureKey.trim());
    return res.json({ enabled });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
