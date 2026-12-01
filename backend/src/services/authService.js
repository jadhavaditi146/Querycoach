/**
 * Authentication & Session Management Service.
 * - Uses bcrypt for password hashing (never stores plaintext)
 * - Uses cryptographically random session tokens stored SHA-256 hashed in SQLite
 * - Never leaks password_hash in returned user objects
 * - Keeps `students` table synchronized 1:1 with `users.id` for seamless FK compatibility
 */

const crypto = require('crypto');
const bcrypt = require('bcrypt');
const { getAppDb } = require('../database/connection');

const BCRYPT_ROUNDS = 10;
const SESSION_TTL_DAYS = 7;
const SESSION_TTL_MS = SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    isGuest: Boolean(row.is_guest),
    createdAt: row.created_at,
  };
}

function hashSessionToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function createSessionForUser(userId) {
  const db = getAppDb();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

  db.prepare(`
    INSERT INTO sessions (user_id, token_hash, expires_at)
    VALUES (?, ?, ?)
  `).run(userId, tokenHash, expiresAt);

  return { token: rawToken, expiresAt };
}

/**
 * Registers a new user account, syncs matching student profile, and creates a persistent session.
 */
async function registerUser({ name, email, password }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = normalizeEmail(email);
  const rawPassword = String(password || '');

  if (cleanName.length < 2 || cleanName.length > 80) {
    const err = new Error('Name must be between 2 and 80 characters.');
    err.statusCode = 400;
    throw err;
  }

  if (!isValidEmail(cleanEmail)) {
    const err = new Error('Please provide a valid email address.');
    err.statusCode = 400;
    throw err;
  }

  if (rawPassword.length < 6 || rawPassword.length > 128) {
    const err = new Error('Password must be between 6 and 128 characters.');
    err.statusCode = 400;
    throw err;
  }

  const db = getAppDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    const err = new Error('An account with this email already exists.');
    err.statusCode = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(rawPassword, BCRYPT_ROUNDS);

  const user = db.transaction(() => {
    // Keep users.id and students.id aligned when legacy student rows exist
    const maxStudentRow = db.prepare('SELECT COALESCE(MAX(id), 0) AS maxId FROM students').get();
    const maxUserRow = db.prepare('SELECT COALESCE(MAX(id), 0) AS maxId FROM users').get();
    const nextId = Math.max(maxStudentRow.maxId, maxUserRow.maxId) + 1;

    db.prepare(`
      INSERT INTO users (id, name, email, password_hash, is_guest)
      VALUES (?, ?, ?, ?, 0)
    `).run(nextId, cleanName, cleanEmail, passwordHash);

    db.prepare(`
      INSERT OR IGNORE INTO students (id, name)
      VALUES (?, ?)
    `).run(nextId, cleanName);

    return db.prepare('SELECT id, name, email, is_guest, created_at FROM users WHERE id = ?').get(nextId);
  })();

  const session = createSessionForUser(user.id);
  return {
    user: sanitizeUser(user),
    token: session.token,
    expiresAt: session.expiresAt,
  };
}

/**
 * Authenticates an existing user by email and password.
 */
async function loginUser({ email, password }) {
  const cleanEmail = normalizeEmail(email);
  const rawPassword = String(password || '');

  if (!cleanEmail || !rawPassword) {
    const err = new Error('Email and password are required.');
    err.statusCode = 400;
    throw err;
  }

  const db = getAppDb();
  const row = db
    .prepare('SELECT id, name, email, password_hash, is_guest, created_at FROM users WHERE email = ?')
    .get(cleanEmail);

  if (!row || row.is_guest === 1 || !row.password_hash.startsWith('$2')) {
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }

  const matches = await bcrypt.compare(rawPassword, row.password_hash);
  if (!matches) {
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }

  // Ensure matching student row exists
  db.prepare('INSERT OR IGNORE INTO students (id, name) VALUES (?, ?)').run(row.id, row.name);

  const session = createSessionForUser(row.id);
  return {
    user: sanitizeUser(row),
    token: session.token,
    expiresAt: session.expiresAt,
  };
}

/**
 * Creates a persistent session for the Guest / Default Student profile (id=1).
 */
function loginAsGuest() {
  const db = getAppDb();
  let guest = db.prepare('SELECT id, name, email, is_guest, created_at FROM users WHERE id = 1').get();
  if (!guest) {
    db.transaction(() => {
      db.prepare('INSERT OR IGNORE INTO students (id, name) VALUES (1, ?)').run('Default Student');
      db.prepare(`
        INSERT OR IGNORE INTO users (id, name, email, password_hash, is_guest)
        VALUES (1, 'Default Student', 'guest@querycoach.local', '!guest_only!', 1)
      `).run();
    })();
    guest = db.prepare('SELECT id, name, email, is_guest, created_at FROM users WHERE id = 1').get();
  }

  const session = createSessionForUser(guest.id);
  return {
    user: sanitizeUser(guest),
    token: session.token,
    expiresAt: session.expiresAt,
  };
}

/**
 * Resolves user from a raw session cookie token (returns null if missing/expired/invalid).
 */
function getUserBySessionToken(rawToken) {
  if (!rawToken || typeof rawToken !== 'string') return null;
  const db = getAppDb();
  const tokenHash = hashSessionToken(rawToken);
  const nowIso = new Date().toISOString();

  const row = db.prepare(`
    SELECT u.id, u.name, u.email, u.is_guest, u.created_at, s.expires_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
    LIMIT 1
  `).get(tokenHash);

  if (!row) return null;

  if (row.expires_at <= nowIso) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  return sanitizeUser(row);
}

/**
 * Revokes a session by its raw token.
 */
function logoutSession(rawToken) {
  if (!rawToken || typeof rawToken !== 'string') return false;
  const db = getAppDb();
  const tokenHash = hashSessionToken(rawToken);
  const info = db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
  return info.changes > 0;
}

/**
 * Updates the authenticated user's display name safely.
 */
function updateUserProfile(userId, { name }) {
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2 || cleanName.length > 80) {
    const err = new Error('Name must be between 2 and 80 characters.');
    err.statusCode = 400;
    throw err;
  }
  const db = getAppDb();
  db.transaction(() => {
    db.prepare('UPDATE users SET name = ? WHERE id = ?').run(cleanName, userId);
    db.prepare('UPDATE students SET name = ? WHERE id = ?').run(cleanName, userId);
  })();
  const updated = db.prepare('SELECT id, name, email, is_guest, created_at FROM users WHERE id = ?').get(userId);
  return sanitizeUser(updated);
}

module.exports = {
  SESSION_TTL_MS,
  sanitizeUser,
  registerUser,
  loginUser,
  loginAsGuest,
  getUserBySessionToken,
  logoutSession,
  updateUserProfile,
};
