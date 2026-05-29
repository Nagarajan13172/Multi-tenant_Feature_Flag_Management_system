'use strict';

const { verifyToken } = require('../utils/token');

/**
 * Authentication middleware. Extracts a Bearer token from the Authorization
 * header, verifies it, and attaches the decoded claims to req.user as:
 *   { userId, role, organizationId }
 * Missing / malformed / invalid / expired tokens all yield a generic 401.
 */
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }

  try {
    const payload = verifyToken(token);
    req.user = {
      userId: payload.userId,
      role: payload.role,
      organizationId: payload.organizationId ?? null,
    };
    return next();
  } catch (err) {
    // TokenExpiredError, JsonWebTokenError, etc. — never leak which one.
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/**
 * Authorization middleware factory. Must run after `authenticate`. Allows the
 * request through only if req.user.role is one of the permitted roles, else 403.
 *
 *   router.post('/', authenticate, requireRole('org_admin'), handler)
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient role' });
    }
    return next();
  };
}

module.exports = { authenticate, requireRole };
