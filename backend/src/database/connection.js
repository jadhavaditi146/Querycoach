/**
 * Database connection management for QueryCoach.
 * Manages two SQLite databases:
 *   1. exercises.db — read-only sample employee database for student SQL practice
 *   2. querycoach.db — application data (students, assessments, submissions, etc.)
 */

const path = require('path');
const Database = require('better-sqlite3');

const DB_DIR = process.env.VERCEL
  ? path.join('/tmp', 'querycoach-data')
  : path.join(__dirname, '..', '..', 'data');

let appDb = null;
let exerciseDb = null;
let exerciseDbReadOnly = null;

/**
 * Returns (and lazily creates) the application database connection.
 */
function getAppDb() {
  if (!appDb) {
    const dbPath = path.join(DB_DIR, 'querycoach.db');
    appDb = new Database(dbPath);
    appDb.pragma('journal_mode = WAL');
    appDb.pragma('foreign_keys = ON');
  }
  return appDb;
}

/**
 * Returns (and lazily creates) the writable exercise database connection.
 * Used only during initialization / seeding.
 */
function getExerciseDb() {
  if (!exerciseDb) {
    const dbPath = path.join(DB_DIR, 'exercises.db');
    exerciseDb = new Database(dbPath);
    exerciseDb.pragma('journal_mode = WAL');
    exerciseDb.pragma('foreign_keys = ON');
  }
  return exerciseDb;
}

/**
 * Returns (and lazily creates) the READ-ONLY exercise database connection.
 * Used for student query execution — ensures students cannot modify data.
 */
function getExerciseDbReadOnly() {
  if (!exerciseDbReadOnly) {
    const dbPath = path.join(DB_DIR, 'exercises.db');
    exerciseDbReadOnly = new Database(dbPath, { readonly: true });
  }
  return exerciseDbReadOnly;
}

/**
 * Ensures the data directory exists.
 */
function ensureDataDir() {
  const fs = require('fs');
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
}

function closeExerciseReadOnly() {
  if (exerciseDbReadOnly) {
    exerciseDbReadOnly.close();
    exerciseDbReadOnly = null;
  }
}

/**
 * Closes all open database connections.
 */
function closeAll() {
  if (appDb) { appDb.close(); appDb = null; }
  if (exerciseDb) { exerciseDb.close(); exerciseDb = null; }
  closeExerciseReadOnly();
}

module.exports = {
  getAppDb,
  getExerciseDb,
  getExerciseDbReadOnly,
  ensureDataDir,
  closeExerciseReadOnly,
  closeAll,
};
