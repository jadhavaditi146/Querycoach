const express = require('express');
const {
  registerUser,
  loginUser,
  loginAsGuest,
  logoutSession,
  updateUserProfile,
} = require('../services/authService');
const {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  requireAuth,
} = require('../middleware/auth');
const { requireBodyFields } = require('../middleware/validateInput');

const router = express.Router();

/**
 * POST /api/auth/register
 */
router.post('/register', requireBodyFields('name', 'email', 'password'), async (req, res, next) => {
  try {
    const { user, token } = await registerUser(req.body);
    res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/login
 */
router.post('/login', requireBodyFields('email', 'password'), async (req, res, next) => {
  try {
    const { user, token } = await loginUser(req.body);
    res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/guest
 * Starts an optional guest session backed by the Guest/Default profile.
 */
router.post('/guest', (req, res, next) => {
  try {
    const { user, token } = loginAsGuest();
    res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/logout
 */
router.post('/logout', (req, res, next) => {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    if (token) {
      logoutSession(token);
    }
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/me
 * Returns current authenticated user or null without throwing 401 on initial session probe.
 */
router.get('/me', (req, res) => {
  res.json({
    authenticated: Boolean(req.user),
    user: req.user || null,
  });
});

/**
 * GET /api/auth/profile
 * Protected profile endpoint (returns 401 when unauthenticated).
 */
router.get('/profile', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

/**
 * PATCH /api/auth/profile
 */
router.patch('/profile', requireAuth, requireBodyFields('name'), (req, res, next) => {
  try {
    const user = updateUserProfile(req.user.id, req.body);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
