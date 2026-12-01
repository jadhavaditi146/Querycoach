/**
 * Isolated Per-User Dataset Service for CSV Imports.
 *
 * Security & Isolation Design:
 *   - Every authenticated user's imported tables live in a dedicated SQLite file:
 *     `backend/data/user_datasets/user_<userId>.db`
 *   - Student A can never query, see, modify, or delete Student B's datasets.
 *   - Application tables (`querycoach.db`) and core exercise data (`exercises.db`)
 *     are completely separate and unreachable from imported dataset connections.
 *   - All user SQL execution opens `user_<userId>.db` strictly `{ readonly: true }`
 *     and passes through `executeReadOnlyOnConnection` from `sqlExecutor.js`.
 */

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { getAppDb } = require('../database/connection');
const { executeReadOnlyOnConnection } = require('./sqlExecutor');
const {
  sanitizeIdentifier,
  validateTableName,
  parseAndValidateCsv,
} = require('./csvParser');

const USER_DATASETS_DIR = path.join(__dirname, '..', '..', 'data', 'user_datasets');
const MAX_DATASETS_PER_USER = 20;

function ensureUserDatasetsDir() {
  if (!fs.existsSync(USER_DATASETS_DIR)) {
    fs.mkdirSync(USER_DATASETS_DIR, { recursive: true });
  }
}

function getUserDatasetDbPath(userId) {
  const safeId = parseInt(userId, 10);
  if (!Number.isInteger(safeId) || safeId < 1) {
    const err = new Error('Invalid user ID for dataset storage.');
    err.statusCode = 400;
    throw err;
  }
  ensureUserDatasetsDir();
  return path.join(USER_DATASETS_DIR, `user_${safeId}.db`);
}

function serializeDatasetRow(row) {
  if (!row) return null;
  let columns = [];
  try {
    columns = JSON.parse(row.columns_json || '[]');
  } catch {
    columns = [];
  }
  return {
    id: row.id,
    userId: row.user_id,
    datasetName: row.dataset_name,
    tableName: row.table_name,
    columns,
    rowCount: row.row_count,
    fileSizeBytes: row.file_size_bytes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getOwnedDatasetOrThrow(userId, datasetId) {
  const db = getAppDb();
  const row = db.prepare('SELECT * FROM user_datasets WHERE id = ?').get(datasetId);
  if (!row) {
    const err = new Error(`Dataset ${datasetId} not found.`);
    err.statusCode = 404;
    throw err;
  }
  if (row.user_id !== userId) {
    const err = new Error('Access denied: you do not own this dataset.');
    err.statusCode = 403;
    throw err;
  }
  return row;
}

/**
 * Previews CSV content, detecting column names, SQLite types, row counts, and sample rows.
 */
function previewCsvDataset({ csvContent, fileName = 'imported_data.csv' }) {
  const parsed = parseAndValidateCsv(csvContent);
  const baseName = path.basename(String(fileName || 'imported_data'), path.extname(String(fileName || '')));
  const suggestedTableName = sanitizeIdentifier(baseName, 'dataset');
  const suggestedDatasetName = baseName.trim() || suggestedTableName;

  return {
    suggestedTableName,
    suggestedDatasetName,
    columns: parsed.columns,
    rowCount: parsed.rowCount,
    previewRows: parsed.previewRows,
    fileSizeBytes: parsed.byteSize,
  };
}

/**
 * Validates and imports a CSV dataset into the user's isolated SQLite database.
 */
function importCsvDataset({ userId, csvContent, tableName, datasetName }) {
  const cleanTableName = validateTableName(tableName);
  const cleanDatasetName = String(datasetName || cleanTableName).trim().slice(0, 80);
  if (!cleanDatasetName) {
    const err = new Error('Dataset name is required.');
    err.statusCode = 400;
    throw err;
  }

  const parsed = parseAndValidateCsv(csvContent);
  const appDb = getAppDb();

  const existingCount = appDb
    .prepare('SELECT COUNT(*) AS cnt FROM user_datasets WHERE user_id = ?')
    .get(userId).cnt;
  if (existingCount >= MAX_DATASETS_PER_USER) {
    const err = new Error(`Maximum limit of ${MAX_DATASETS_PER_USER} imported datasets reached. Delete an unused dataset first.`);
    err.statusCode = 400;
    throw err;
  }

  const duplicate = appDb
    .prepare('SELECT id FROM user_datasets WHERE user_id = ? AND table_name = ?')
    .get(userId, cleanTableName);
  if (duplicate) {
    const err = new Error(`A dataset table named '${cleanTableName}' already exists in your workspace. Choose a unique table name.`);
    err.statusCode = 409;
    throw err;
  }

  const dbPath = getUserDatasetDbPath(userId);
  const userDb = new Database(dbPath);
  try {
    userDb.pragma('journal_mode = WAL');
    const colDefs = parsed.columns
      .map((col) => `"${col.name}" ${col.type}`)
      .join(', ');

    const placeholders = parsed.columns.map(() => '?').join(', ');
    const quotedCols = parsed.columns.map((c) => `"${c.name}"`).join(', ');

    const importTx = userDb.transaction(() => {
      userDb.exec(`CREATE TABLE "${cleanTableName}" (${colDefs})`);
      const insertStmt = userDb.prepare(
        `INSERT INTO "${cleanTableName}" (${quotedCols}) VALUES (${placeholders})`
      );
      for (const row of parsed.rows) {
        insertStmt.run(...row);
      }
    });

    importTx();
  } finally {
    userDb.close();
  }

  const storedColumns = parsed.columns.map((c) => ({
    name: c.name,
    type: c.type,
    nullable: true,
    primaryKey: false,
    foreignKey: null,
  }));

  const info = appDb.prepare(`
    INSERT INTO user_datasets (user_id, dataset_name, table_name, columns_json, row_count, file_size_bytes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    cleanDatasetName,
    cleanTableName,
    JSON.stringify(storedColumns),
    parsed.rowCount,
    parsed.byteSize
  );

  const created = appDb.prepare('SELECT * FROM user_datasets WHERE id = ?').get(info.lastInsertRowid);
  return serializeDatasetRow(created);
}

/**
 * Lists all datasets belonging strictly to the authenticated user.
 */
function listUserDatasets(userId) {
  const appDb = getAppDb();
  const rows = appDb.prepare(`
    SELECT * FROM user_datasets
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
  `).all(userId);
  return rows.map(serializeDatasetRow);
}

/**
 * Returns SchemaViewer-compatible metadata for a specific owned dataset.
 */
function getUserDatasetSchema(userId, datasetId) {
  const row = getOwnedDatasetOrThrow(userId, datasetId);
  const dataset = serializeDatasetRow(row);
  return {
    database: `${dataset.datasetName} (Custom CSV · Read-only)`,
    datasetId: dataset.id,
    tables: [
      {
        name: dataset.tableName,
        rowCount: dataset.rowCount,
        columns: dataset.columns,
      },
    ],
  };
}

/**
 * Safely renames a user dataset's display name and/or SQL table name.
 */
function renameUserDataset(userId, datasetId, { datasetName, tableName }) {
  const existing = getOwnedDatasetOrThrow(userId, datasetId);
  const appDb = getAppDb();

  const nextDatasetName =
    datasetName !== undefined ? String(datasetName).trim().slice(0, 80) : existing.dataset_name;
  if (!nextDatasetName) {
    const err = new Error('Dataset name cannot be empty.');
    err.statusCode = 400;
    throw err;
  }

  const nextTableName =
    tableName !== undefined ? validateTableName(tableName) : existing.table_name;

  if (nextTableName !== existing.table_name) {
    const clash = appDb
      .prepare('SELECT id FROM user_datasets WHERE user_id = ? AND table_name = ? AND id != ?')
      .get(userId, nextTableName, datasetId);
    if (clash) {
      const err = new Error(`Table name '${nextTableName}' is already in use in your workspace.`);
      err.statusCode = 409;
      throw err;
    }

    const dbPath = getUserDatasetDbPath(userId);
    const userDb = new Database(dbPath);
    try {
      userDb.exec(`ALTER TABLE "${existing.table_name}" RENAME TO "${nextTableName}"`);
    } finally {
      userDb.close();
    }
  }

  appDb.prepare(`
    UPDATE user_datasets
    SET dataset_name = ?, table_name = ?, updated_at = datetime('now')
    WHERE id = ? AND user_id = ?
  `).run(nextDatasetName, nextTableName, datasetId, userId);

  const updated = appDb.prepare('SELECT * FROM user_datasets WHERE id = ?').get(datasetId);
  return serializeDatasetRow(updated);
}

/**
 * Deletes an imported dataset belonging to the user.
 */
function deleteUserDataset(userId, datasetId) {
  const existing = getOwnedDatasetOrThrow(userId, datasetId);
  const dbPath = getUserDatasetDbPath(userId);

  if (fs.existsSync(dbPath)) {
    const userDb = new Database(dbPath);
    try {
      userDb.exec(`DROP TABLE IF EXISTS "${existing.table_name}"`);
    } finally {
      userDb.close();
    }
  }

  const appDb = getAppDb();
  appDb.prepare('DELETE FROM user_datasets WHERE id = ? AND user_id = ?').run(datasetId, userId);
  return { deletedId: datasetId, tableName: existing.table_name };
}

/**
 * Executes a validated read-only SQL query against the user's isolated dataset DB.
 */
function executeUserDatasetQuery(userId, datasetId, rawSql, options = {}) {
  const existing = getOwnedDatasetOrThrow(userId, datasetId);
  const dbPath = getUserDatasetDbPath(userId);
  if (!fs.existsSync(dbPath)) {
    const err = new Error(`Storage file for dataset '${existing.table_name}' was not found.`);
    err.statusCode = 404;
    throw err;
  }

  const userDbReadOnly = new Database(dbPath, { readonly: true });
  try {
    return executeReadOnlyOnConnection(userDbReadOnly, rawSql, options);
  } finally {
    userDbReadOnly.close();
  }
}

module.exports = {
  previewCsvDataset,
  importCsvDataset,
  listUserDatasets,
  getUserDatasetSchema,
  renameUserDataset,
  deleteUserDataset,
  executeUserDatasetQuery,
  getUserDatasetDbPath,
};
