/**
 * Authentication & Ownership Verification Middleware.
 */

const { getUserBySessionToken, SESSION_TTL_MS } = require('../services/authService');
const { createError } = require('./errorHandler');

const SESSION_COOKIE_NAME = 'querycoach_session';

function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_MS,
  };
}

/**
 * Attaches req.user if a valid session cookie is present (non-blocking).
 */
function attachUser(req, res, next) {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    req.user = token ? getUserBySessionToken(token) : null;
  } catch {
    req.user = null;
  }
  next();
}

/**
 * Rejects unauthenticated requests with 401 Unauthorized.
 */
function requireAuth(req, res, next) {
  if (!req.user) {
    return next(createError(401, 'Authentication required. Please sign in to continue.'));
  }
  return next();
}

/**
 * Resolves the active user ID from req.user and rejects any attempt
 * to inspect or mutate another user's studentId with 403 Forbidden.
 */
function resolveOwnedStudentId(req) {
  if (!req.user) {
    throw createError(401, 'Authentication required.');
  }
  const requestedRaw = req.query?.studentId ?? req.body?.studentId;
  if (requestedRaw !== undefined && requestedRaw !== null && requestedRaw !== '') {
    const parsed = parseInt(String(requestedRaw), 10);
    if (Number.isNaN(parsed) || parsed !== req.user.id) {
      throw createError(403, 'Access denied: you cannot access another learner\'s records.');
    }
  }
  return req.user.id;
}

module.exports = {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  attachUser,
  requireAuth,
  resolveOwnedStudentId,
};
