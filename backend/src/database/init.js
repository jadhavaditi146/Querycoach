/**
 * Database initialization — reads SQL schemas and creates tables.
 */

const fs = require('fs');
const path = require('path');
const {
  getAppDb,
  getExerciseDb,
  ensureDataDir,
  closeExerciseReadOnly,
} = require('./connection');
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

  // Ensure a default student exists for guest/legacy compatibility
  const defaultStudent = appDb.prepare('SELECT id FROM students WHERE id = 1').get();
  if (!defaultStudent) {
    appDb.prepare('INSERT INTO students (id, name) VALUES (1, ?)').run('Default Student');
    console.log('[DB] Default student created (id=1)');
  }

  // Safely migrate any existing students rows into users (preserving IDs & records)
  const existingStudents = appDb.prepare('SELECT id, name, created_at FROM students ORDER BY id ASC').all();
  const findUserById = appDb.prepare('SELECT id FROM users WHERE id = ?');
  const findUserByEmail = appDb.prepare('SELECT id FROM users WHERE email = ?');
  const insertUser = appDb.prepare(`
    INSERT INTO users (id, name, email, password_hash, is_guest, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  for (const s of existingStudents) {
    if (findUserById.get(s.id)) continue;
    const isDefaultGuest = s.id === 1;
    let candidateEmail = isDefaultGuest
      ? 'guest@querycoach.local'
      : `learner${s.id}@querycoach.local`;
    if (findUserByEmail.get(candidateEmail)) {
      candidateEmail = `learner_${s.id}_${Date.now()}@querycoach.local`;
    }
    insertUser.run(
      s.id,
      s.name,
      candidateEmail,
      '!migrated_non_password_login!',
      isDefaultGuest ? 1 : 0,
      s.created_at || new Date().toISOString()
    );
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

/**
 * Restores exercises.db to its pristine original sample dataset
 * without touching querycoach.db (assessments, accounts, submissions, history remain intact).
 */
function resetExerciseWorkspace() {
  ensureDataDir();
  closeExerciseReadOnly();

  const exerciseDb = getExerciseDb();
  const exerciseSchemaPath = path.join(__dirname, 'exerciseSchema.sql');
  const exerciseSchema = fs.readFileSync(exerciseSchemaPath, 'utf-8');
  exerciseDb.exec(exerciseSchema);

  const restoreTx = exerciseDb.transaction(() => {
    exerciseDb.prepare('DELETE FROM employee_projects').run();
    exerciseDb.prepare('DELETE FROM projects').run();
    exerciseDb.prepare('DELETE FROM employees').run();
    exerciseDb.prepare('DELETE FROM departments').run();
    seedExerciseDb(exerciseDb);
  });

  restoreTx();
  return true;
}

module.exports = { initDatabases, resetExerciseWorkspace };
