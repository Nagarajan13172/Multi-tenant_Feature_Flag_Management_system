'use strict';

const jwt = require('jsonwebtoken');
const config = require('../config');

/**
 * Sign a session token. The payload carries exactly the claims every protected
 * route needs for authorization and tenant isolation:
 *   { userId, role, organizationId }
 * organizationId is null for the super admin.
 */
function signToken({ userId, role, organizationId }) {
  return jwt.sign(
    { userId, role, organizationId: organizationId ?? null },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
}

/**
 * Verify and decode a token. Throws (JsonWebTokenError / TokenExpiredError) on
 * invalid or expired tokens — callers translate that into a 401.
 */
function verifyToken(token) {
  return jwt.verify(token, config.jwt.secret);
}

module.exports = { signToken, verifyToken };
