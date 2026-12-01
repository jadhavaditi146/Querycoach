/**
 * Hardened read-only SQL execution service against exercises.db.
 * Enforces:
 *   1. Separate read-only SQLite connection (exercises.db only, never querycoach.db)
 *   2. Lexical validation (single SELECT/WITH statement, no comments smuggling, no DDL/DML/PRAGMA/ATTACH)
 *   3. SQLite compiled statement verification (stmt.readonly === true)
 *   4. Row limit (MAX_ROWS) and execution time guard (MAX_EXECUTION_MS)
 */

const { getExerciseDbReadOnly } = require('../database/connection');

const MAX_QUERY_LENGTH = 4000;
const MAX_ROWS = 500;
const MAX_EXECUTION_MS = 2000;

const ALLOWED_TABLES = ['departments', 'employees', 'projects', 'employee_projects'];

const FORBIDDEN_KEYWORDS = new Set([
  'INSERT',
  'UPDATE',
  'DELETE',
  'DROP',
  'ALTER',
  'CREATE',
  'REPLACE',
  'TRUNCATE',
  'ATTACH',
  'DETACH',
  'PRAGMA',
  'VACUUM',
  'REINDEX',
  'ANALYZE',
  'BEGIN',
  'COMMIT',
  'ROLLBACK',
  'SAVEPOINT',
  'RELEASE',
  'EXPLAIN',
  'LOAD_EXTENSION',
  'FTS3_TOKENIZER',
  'SQLITE_MASTER',
  'SQLITE_SCHEMA',
  'SQLITE_TEMP_MASTER',
  'SQLITE_TEMP_SCHEMA',
  'SQLITE_COMPILEOPTION_GET',
  'SQLITE_COMPILEOPTION_USED',
  'SQLITE_SOURCE_ID',
  'SQLITE_VERSION',
  'RANDOMBLOB',
  'ZEROBLOB',
  'QUERYCOACH',
]);

class SqlSecurityError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SqlSecurityError';
    this.statusCode = 400;
    this.isSecurityError = true;
  }
}

/**
 * Strips SQL comments (-- and /* *\/) while preserving string literals ('...' and "...").
 * Replaces comments with spaces so split tokens cannot be smuggled together.
 */
function stripCommentsPreservingStrings(sql) {
  let out = '';
  let i = 0;
  const len = sql.length;

  while (i < len) {
    const ch = sql[i];
    const next = sql[i + 1];

    // Single-quoted string literal
    if (ch === "'") {
      out += ch;
      i += 1;
      while (i < len) {
        out += sql[i];
        if (sql[i] === "'" && sql[i + 1] === "'") {
          out += sql[i + 1];
          i += 2;
          continue;
        }
        if (sql[i] === "'") {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }

    // Double-quoted identifier
    if (ch === '"') {
      out += ch;
      i += 1;
      while (i < len) {
        out += sql[i];
        if (sql[i] === '"' && sql[i + 1] === '"') {
          out += sql[i + 1];
          i += 2;
          continue;
        }
        if (sql[i] === '"') {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }

    // Backtick-quoted identifier
    if (ch === '`') {
      out += ch;
      i += 1;
      while (i < len) {
        out += sql[i];
        if (sql[i] === '`') {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }

    // Line comment --
    if (ch === '-' && next === '-') {
      out += ' ';
      i += 2;
      while (i < len && sql[i] !== '\n') {
        i += 1;
      }
      continue;
    }

    // Block comment /* ... */
    if (ch === '/' && next === '*') {
      out += ' ';
      i += 2;
      while (i < len && !(sql[i] === '*' && sql[i + 1] === '/')) {
        i += 1;
      }
      i += 2;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

/**
 * Extracts non-string SQL segments and checks semicolons outside string literals.
 */
function analyzeSqlStructure(cleanedSql) {
  let outsideStrings = '';
  const semicolonPositions = [];
  let i = 0;
  const len = cleanedSql.length;

  while (i < len) {
    const ch = cleanedSql[i];

    if (ch === "'") {
      outsideStrings += ' ';
      i += 1;
      while (i < len) {
        if (cleanedSql[i] === "'" && cleanedSql[i + 1] === "'") {
          i += 2;
          continue;
        }
        if (cleanedSql[i] === "'") {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }

    if (ch === '"') {
      // Keep double-quoted identifier text so forbidden identifiers like "sqlite_master" are inspected
      let ident = '';
      i += 1;
      while (i < len) {
        if (cleanedSql[i] === '"' && cleanedSql[i + 1] === '"') {
          ident += '"';
          i += 2;
          continue;
        }
        if (cleanedSql[i] === '"') {
          i += 1;
          break;
        }
        ident += cleanedSql[i];
        i += 1;
      }
      outsideStrings += ` ${ident} `;
      continue;
    }

    if (ch === ';') {
      semicolonPositions.push(i);
    }

    outsideStrings += ch;
    i += 1;
  }

  return { outsideStrings, semicolonPositions };
}

/**
 * Validates that the SQL query is a safe, single read-only SELECT/WITH query.
 * Returns normalized SQL without trailing semicolon.
 */
function validateReadOnlySql(rawSql) {
  if (typeof rawSql !== 'string') {
    throw new SqlSecurityError('SQL query must be a string.');
  }

  const trimmed = rawSql.trim();
  if (!trimmed) {
    throw new SqlSecurityError('Please enter a SQL query to execute.');
  }

  if (trimmed.length > MAX_QUERY_LENGTH) {
    throw new SqlSecurityError(`SQL query exceeds maximum allowed length (${MAX_QUERY_LENGTH} characters).`);
  }

  const cleaned = stripCommentsPreservingStrings(trimmed).trim();
  if (!cleaned) {
    throw new SqlSecurityError('SQL query cannot contain only comments.');
  }

  const { outsideStrings, semicolonPositions } = analyzeSqlStructure(cleaned);

  if (semicolonPositions.length > 1) {
    throw new SqlSecurityError('Multiple SQL statements are not allowed. Run one SELECT query at a time.');
  }

  let normalizedSql = cleaned;
  if (semicolonPositions.length === 1) {
    const semiIdx = semicolonPositions[0];
    const trailing = cleaned.slice(semiIdx + 1).trim();
    if (trailing.length > 0) {
      throw new SqlSecurityError('Multiple SQL statements are not allowed. Remove statements after the semicolon.');
    }
    normalizedSql = cleaned.slice(0, semiIdx).trim();
  }

  if (!normalizedSql) {
    throw new SqlSecurityError('Please enter a valid SELECT query.');
  }

  // Extract word tokens outside string literals
  const tokens = outsideStrings
    .replace(/;/g, ' ')
    .match(/[A-Za-z_][A-Za-z0-9_]*/g) || [];

  if (tokens.length === 0) {
    throw new SqlSecurityError('Please enter a valid SELECT query.');
  }

  const firstToken = tokens[0].toUpperCase();
  if (firstToken !== 'SELECT' && firstToken !== 'WITH') {
    throw new SqlSecurityError('Only read-only SELECT queries are permitted in the playground.');
  }

  for (const token of tokens) {
    const upper = token.toUpperCase();
    if (FORBIDDEN_KEYWORDS.has(upper)) {
      throw new SqlSecurityError(`Operation or identifier '${upper}' is not permitted in read-only mode.`);
    }
  }

  return normalizedSql;
}

/**
 * Converts raw column + array rows into structured objects (ensuring unique display keys if duplicate column names exist)
 * while also returning rawRows for exact column-position evaluation.
 */
function formatRows(columns, rawRows) {
  const seen = new Map();
  const displayColumns = columns.map((col) => {
    const count = seen.get(col) || 0;
    seen.set(col, count + 1);
    return count === 0 ? col : `${col}_${count + 1}`;
  });

  const rows = rawRows.map((arr) => {
    const obj = {};
    for (let i = 0; i < displayColumns.length; i += 1) {
      obj[displayColumns[i]] = arr[i];
    }
    return obj;
  });

  return { displayColumns, rows };
}

/**
 * Executes a validated read-only SQL query against any given read-only SQLite connection.
 * @param {object} db - better-sqlite3 Database instance opened in readonly mode
 * @param {string} rawSql
 * @param {{ maxRows?: number, timeoutMs?: number }} options
 */
function executeReadOnlyOnConnection(db, rawSql, options = {}) {
  const maxRows = Math.min(options.maxRows || MAX_ROWS, MAX_ROWS);
  const timeoutMs = Math.min(options.timeoutMs || MAX_EXECUTION_MS, MAX_EXECUTION_MS);

  const normalizedSql = validateReadOnlySql(rawSql);
  const startTime = Date.now();

  let stmt;
  try {
    stmt = db.prepare(normalizedSql);
  } catch (err) {
    const syntaxErr = new Error(err.message);
    syntaxErr.statusCode = 400;
    syntaxErr.isSqlSyntaxError = true;
    throw syntaxErr;
  }

  if (!stmt.readonly) {
    throw new SqlSecurityError('Only read-only SELECT queries are permitted.');
  }

  const columnMeta = stmt.columns();
  const columns = columnMeta.map((c) => c.name);
  const rawRows = [];
  let truncated = false;

  try {
    const iterator = stmt.raw(true).iterate();
    for (const row of iterator) {
      if (Date.now() - startTime > timeoutMs) {
        if (typeof iterator.return === 'function') {
          iterator.return();
        }
        const timeoutErr = new Error(`Query exceeded the ${timeoutMs}ms execution limit.`);
        timeoutErr.statusCode = 408;
        timeoutErr.isTimeoutError = true;
        throw timeoutErr;
      }

      if (rawRows.length >= maxRows) {
        truncated = true;
        if (typeof iterator.return === 'function') {
          iterator.return();
        }
        break;
      }

      rawRows.push(row);
    }
  } catch (err) {
    if (err.isTimeoutError || err.isSecurityError) {
      throw err;
    }
    const execErr = new Error(err.message);
    execErr.statusCode = 400;
    execErr.isSqlSyntaxError = true;
    throw execErr;
  }

  const executionTimeMs = Date.now() - startTime;
  const { displayColumns, rows } = formatRows(columns, rawRows);

  return {
    columns,
    displayColumns,
    rows,
    rawRows,
    rowCount: rawRows.length,
    truncated,
    maxRows,
    executionTimeMs,
  };
}

/**
 * Executes a validated read-only SQL query against exercises.db.
 * @param {string} rawSql
 * @param {{ maxRows?: number, timeoutMs?: number }} options
 */
function executeReadOnlyQuery(rawSql, options = {}) {
  const db = getExerciseDbReadOnly();
  return executeReadOnlyOnConnection(db, rawSql, options);
}

/**
 * Returns schema metadata for the sample employee database (exercises.db)
 * for the frontend Schema Viewer.
 */
function getExerciseSchemaMetadata() {
  const db = getExerciseDbReadOnly();
  const tables = [];

  for (const tableName of ALLOWED_TABLES) {
    const cols = db.prepare(`PRAGMA table_info(${tableName})`).all();
    const fks = db.prepare(`PRAGMA foreign_key_list(${tableName})`).all();
    const countRow = db.prepare(`SELECT COUNT(*) AS count FROM ${tableName}`).get();

    const fkMap = new Map();
    for (const fk of fks) {
      fkMap.set(fk.from, { table: fk.table, column: fk.to });
    }

    tables.push({
      name: tableName,
      rowCount: countRow.count,
      columns: cols.map((col) => ({
        name: col.name,
        type: col.type || 'TEXT',
        nullable: col.notnull === 0,
        primaryKey: col.pk > 0,
        foreignKey: fkMap.get(col.name) || null,
      })),
    });
  }

  return {
    database: 'Employee Sample Database (read-only)',
    tables,
  };
}

module.exports = {
  executeReadOnlyQuery,
  executeReadOnlyOnConnection,
  validateReadOnlySql,
  getExerciseSchemaMetadata,
  SqlSecurityError,
  MAX_ROWS,
  MAX_EXECUTION_MS,
  ALLOWED_TABLES,
};
