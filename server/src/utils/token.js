/*
 * JSON Web Token helpers.
 */
const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

/** Create a signed login token containing the user id and role. */
function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
    algorithm: 'HS256',
  });
}

/** Verify a token. Throws if it is invalid or expired. */
function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
}

module.exports = { signToken, verifyToken };
