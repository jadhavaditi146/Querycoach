/**
 * Strict RFC-4180 CSV Parser, Schema Detector & Sanitizer for QueryCoach Dataset Import.
 * Enforces file size, row count, column count, identifier safety, and CSV structure validation.
 */

const MAX_CSV_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_CSV_ROWS = 5000;
const MAX_CSV_COLUMNS = 50;

const RESERVED_SQL_WORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'GROUP', 'BY', 'HAVING', 'ORDER', 'LIMIT', 'OFFSET',
  'INSERT', 'UPDATE', 'DELETE', 'DROP', 'ALTER', 'CREATE', 'TABLE', 'INDEX',
  'JOIN', 'INNER', 'LEFT', 'RIGHT', 'OUTER', 'CROSS', 'ON', 'AS', 'AND', 'OR',
  'NOT', 'NULL', 'IS', 'IN', 'BETWEEN', 'LIKE', 'CASE', 'WHEN', 'THEN', 'ELSE',
  'END', 'WITH', 'UNION', 'ALL', 'DISTINCT', 'PRIMARY', 'KEY', 'FOREIGN',
  'VALUES', 'INTO', 'SET', 'SQLITE_MASTER', 'SQLITE_SCHEMA', 'QUERYCOACH',
]);

/**
 * Sanitizes an arbitrary string into a safe SQLite column or table identifier.
 */
function sanitizeIdentifier(raw, fallbackPrefix = 'col') {
  let cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');

  if (!cleaned) {
    cleaned = fallbackPrefix;
  }
  if (/^[0-9]/.test(cleaned)) {
    cleaned = `${fallbackPrefix}_${cleaned}`;
  }
  if (cleaned.startsWith('sqlite_') || cleaned.includes('querycoach')) {
    cleaned = `user_${cleaned}`;
  }
  if (RESERVED_SQL_WORDS.has(cleaned.toUpperCase())) {
    cleaned = `${cleaned}_col`;
  }
  return cleaned.slice(0, 48);
}

/**
 * Validates and sanitizes a user-chosen table name strictly.
 */
function validateTableName(rawTableName) {
  const trimmed = String(rawTableName || '').trim().toLowerCase();
  if (!trimmed) {
    const err = new Error('Table name is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!/^[a-z][a-z0-9_]{0,47}$/.test(trimmed)) {
    const err = new Error(
      'Table name must start with a letter and contain only lowercase letters, numbers, and underscores (max 48 characters).'
    );
    err.statusCode = 400;
    throw err;
  }
  if (trimmed.startsWith('sqlite_') || trimmed.includes('querycoach')) {
    const err = new Error('Reserved system prefix is not allowed in table names.');
    err.statusCode = 400;
    throw err;
  }
  if (RESERVED_SQL_WORDS.has(trimmed.toUpperCase())) {
    const err = new Error(`'${trimmed}' is a reserved SQL keyword. Please choose a different table name.`);
    err.statusCode = 400;
    throw err;
  }
  return trimmed;
}

/**
 * Parses CSV text cleanly with strict quote & line validation.
 */
function parseCsvRecords(csvText) {
  if (typeof csvText !== 'string') {
    const err = new Error('CSV content must be text.');
    err.statusCode = 400;
    throw err;
  }

  const byteLen = Buffer.byteLength(csvText, 'utf8');
  if (byteLen === 0 || !csvText.trim()) {
    const err = new Error('CSV file is empty.');
    err.statusCode = 400;
    throw err;
  }
  if (byteLen > MAX_CSV_BYTES) {
    const err = new Error(`CSV file exceeds the maximum limit (${Math.round(MAX_CSV_BYTES / (1024 * 1024))} MB).`);
    err.statusCode = 400;
    throw err;
  }
  if (csvText.includes('\0')) {
    const err = new Error('Invalid file content: binary or null bytes detected. Please upload a valid UTF-8 CSV file.');
    err.statusCode = 400;
    throw err;
  }

  // Strip UTF-8 BOM if present
  const text = csvText.charCodeAt(0) === 0xfeff ? csvText.slice(1) : csvText;

  const records = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let justClosedQuote = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
        justClosedQuote = true;
      } else {
        field += ch;
      }
      continue;
    }

    if (justClosedQuote) {
      if (ch === ',' || ch === '\n' || ch === '\r') {
        justClosedQuote = false;
      } else if (ch === ' ' || ch === '\t') {
        continue;
      } else {
        const err = new Error(`Malformed CSV quoting at row ${records.length + 1}.`);
        err.statusCode = 400;
        throw err;
      }
    }

    if (ch === '"') {
      if (field.length > 0) {
        const err = new Error(`Unexpected quote inside unquoted CSV field at row ${records.length + 1}.`);
        err.statusCode = 400;
        throw err;
      }
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      records.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      records.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }

    if (records.length > MAX_CSV_ROWS + 1) {
      const err = new Error(`CSV exceeds maximum allowed row count (${MAX_CSV_ROWS} data rows).`);
      err.statusCode = 400;
      throw err;
    }
  }

  if (inQuotes) {
    const err = new Error('Malformed CSV: unclosed quotation mark.');
    err.statusCode = 400;
    throw err;
  }

  // Push final line if non-empty or trailing comma
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    records.push(row);
  }

  // Drop trailing completely empty line
  while (
    records.length > 0 &&
    records[records.length - 1].length === 1 &&
    records[records.length - 1][0].trim() === ''
  ) {
    records.pop();
  }

  return records;
}

function inferColumnType(values) {
  let hasValue = false;
  let allInt = true;
  let allNum = true;

  for (const raw of values) {
    const trimmed = String(raw ?? '').trim();
    if (trimmed === '') continue;
    hasValue = true;
    if (!/^-?\d+$/.test(trimmed)) {
      allInt = false;
    }
    if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
      allNum = false;
      break;
    }
  }

  if (!hasValue) return 'TEXT';
  if (allInt) return 'INTEGER';
  if (allNum) return 'REAL';
  return 'TEXT';
}

function coerceCellValue(raw, sqlType) {
  const trimmed = String(raw ?? '').trim();
  if (trimmed === '') return null;
  if (sqlType === 'INTEGER') {
    const num = Number.parseInt(trimmed, 10);
    return Number.isSafeInteger(num) ? num : trimmed;
  }
  if (sqlType === 'REAL') {
    const num = Number.parseFloat(trimmed);
    return Number.isFinite(num) ? num : trimmed;
  }
  return String(raw);
}

/**
 * Parses and validates CSV text into structured columns (with types) + coerced rows.
 */
function parseAndValidateCsv(csvText) {
  const records = parseCsvRecords(csvText);

  if (records.length < 2) {
    const err = new Error('CSV must include a header row and at least one data row.');
    err.statusCode = 400;
    throw err;
  }

  const rawHeaders = records[0];
  if (rawHeaders.length === 0 || rawHeaders.every((h) => !String(h || '').trim())) {
    const err = new Error('CSV header row cannot be empty.');
    err.statusCode = 400;
    throw err;
  }
  if (rawHeaders.length > MAX_CSV_COLUMNS) {
    const err = new Error(`CSV exceeds maximum allowed column count (${MAX_CSV_COLUMNS}).`);
    err.statusCode = 400;
    throw err;
  }

  // Deduplicate sanitized column names
  const seenCols = new Map();
  const colNames = rawHeaders.map((h, idx) => {
    const base = sanitizeIdentifier(h, `col_${idx + 1}`);
    const count = seenCols.get(base) || 0;
    seenCols.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`.slice(0, 48);
  });

  const dataRecords = records.slice(1);
  if (dataRecords.length > MAX_CSV_ROWS) {
    const err = new Error(`CSV exceeds maximum allowed row count (${MAX_CSV_ROWS}).`);
    err.statusCode = 400;
    throw err;
  }

  for (let r = 0; r < dataRecords.length; r += 1) {
    if (dataRecords[r].length !== colNames.length) {
      const err = new Error(
        `CSV column count mismatch on data row ${r + 1}: expected ${colNames.length} columns, found ${dataRecords[r].length}.`
      );
      err.statusCode = 400;
      throw err;
    }
  }

  const columns = colNames.map((name, colIdx) => {
    const colValues = dataRecords.map((r) => r[colIdx]);
    return {
      name,
      originalName: String(rawHeaders[colIdx] || '').trim() || name,
      type: inferColumnType(colValues),
    };
  });

  const rows = dataRecords.map((rawRow) =>
    columns.map((col, idx) => coerceCellValue(rawRow[idx], col.type))
  );

  const previewRows = rows.slice(0, 10).map((arr) => {
    const obj = {};
    for (let i = 0; i < columns.length; i += 1) {
      obj[columns[i].name] = arr[i];
    }
    return obj;
  });

  return {
    columns,
    rows,
    rowCount: rows.length,
    previewRows,
    byteSize: Buffer.byteLength(csvText, 'utf8'),
  };
}

module.exports = {
  MAX_CSV_BYTES,
  MAX_CSV_ROWS,
  MAX_CSV_COLUMNS,
  sanitizeIdentifier,
  validateTableName,
  parseAndValidateCsv,
};
