'use strict';

const bcrypt = require('bcrypt');

const SALT_ROUNDS = 10;

/** Hash a plaintext password for storage. */
function hashPassword(plaintext) {
  return bcrypt.hash(plaintext, SALT_ROUNDS);
}

/** Compare a plaintext password against a stored bcrypt hash. */
function verifyPassword(plaintext, hash) {
  return bcrypt.compare(plaintext, hash);
}

module.exports = { hashPassword, verifyPassword };
