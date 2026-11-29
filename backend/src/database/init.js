/**
 * Database initialization — reads SQL schemas and creates tables.
 */

const fs = require('fs');
const path = require('path');
const { getAppDb, getExerciseDb, ensureDataDir } = require('./connection');
const { seedExerciseDb } = require('./seed');

/**
 * Initializes both databases: creates tables and seeds data if needed.
 */
function initDatabases() {
  ensureDataDir();

  // --- Application database ---
  const appDb = getAppDb();
  const appSchemaPath = path.join(__dirname, 'appSchema.sql');
  const appSchema = fs.readFileSync(appSchemaPath, 'utf-8');
  appDb.exec(appSchema);
  console.log('[DB] Application database initialized (querycoach.db)');

  // Ensure a default student exists for single-user mode
  const defaultStudent = appDb.prepare('SELECT id FROM students WHERE id = 1').get();
  if (!defaultStudent) {
    appDb.prepare('INSERT INTO students (name) VALUES (?)').run('Default Student');
    console.log('[DB] Default student created (id=1)');
  }

  // --- Exercise database ---
  const exerciseDb = getExerciseDb();
  const exerciseSchemaPath = path.join(__dirname, 'exerciseSchema.sql');
  const exerciseSchema = fs.readFileSync(exerciseSchemaPath, 'utf-8');
  exerciseDb.exec(exerciseSchema);
  console.log('[DB] Exercise database schema initialized (exercises.db)');

  // Seed only if the departments table is empty
  const count = exerciseDb.prepare('SELECT COUNT(*) AS cnt FROM departments').get();
  if (count.cnt === 0) {
    seedExerciseDb(exerciseDb);
    console.log('[DB] Exercise database seeded with sample data');
  } else {
    console.log('[DB] Exercise database already contains data — skipping seed');
  }
}

module.exports = { initDatabases };
