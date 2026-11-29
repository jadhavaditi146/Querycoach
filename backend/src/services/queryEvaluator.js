/**
 * Deterministic SQL Query Evaluation Engine.
 * Compares student query results against expected query results on exercises.db.
 * Correctness is ALWAYS determined deterministically here — never by an LLM.
 */

const { executeReadOnlyQuery } = require('./sqlExecutor');
const { getQuestionById } = require('../data/questions');

const MAX_SAMPLE_DIFF = 5;

function normalizeCellValue(value) {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return String(value);
    return Number(value.toFixed(4));
  }
  return value;
}

function serializeCell(value) {
  const norm = normalizeCellValue(value);
  if (norm === null) return '__SQL_NULL__';
  if (typeof norm === 'number') return `N:${norm}`;
  return `S:${String(norm)}`;
}

function serializeRow(rowArray) {
  return rowArray.map(serializeCell).join('|~|');
}

function rawRowToObject(columns, rowArray) {
  const obj = {};
  for (let i = 0; i < columns.length; i += 1) {
    obj[columns[i]] = rowArray[i];
  }
  return obj;
}

function compareMultisetRows(expectedCols, expectedRawRows, actualRawRows) {
  const expectedCounts = new Map();
  const expectedRowByKey = new Map();

  for (const row of expectedRawRows) {
    const key = serializeRow(row);
    expectedCounts.set(key, (expectedCounts.get(key) || 0) + 1);
    if (!expectedRowByKey.has(key)) expectedRowByKey.set(key, row);
  }

  const actualCounts = new Map();
  const actualRowByKey = new Map();
  for (const row of actualRawRows) {
    const key = serializeRow(row);
    actualCounts.set(key, (actualCounts.get(key) || 0) + 1);
    if (!actualRowByKey.has(key)) actualRowByKey.set(key, row);
  }

  const missingRows = [];
  let missingRowCount = 0;
  for (const [key, expCount] of expectedCounts.entries()) {
    const actCount = actualCounts.get(key) || 0;
    if (expCount > actCount) {
      const diff = expCount - actCount;
      missingRowCount += diff;
      if (missingRows.length < MAX_SAMPLE_DIFF) {
        missingRows.push(rawRowToObject(expectedCols, expectedRowByKey.get(key)));
      }
    }
  }

  const extraRows = [];
  let extraRowCount = 0;
  for (const [key, actCount] of actualCounts.entries()) {
    const expCount = expectedCounts.get(key) || 0;
    if (actCount > expCount) {
      const diff = actCount - expCount;
      extraRowCount += diff;
      if (extraRows.length < MAX_SAMPLE_DIFF) {
        extraRows.push(rawRowToObject(expectedCols, actualRowByKey.get(key)));
      }
    }
  }

  return {
    matchesMultiset: missingRowCount === 0 && extraRowCount === 0,
    missingRowCount,
    extraRowCount,
    missingRowsSample: missingRows,
    extraRowsSample: extraRows,
  };
}

function compareOrderedRows(expectedRawRows, actualRawRows) {
  if (expectedRawRows.length !== actualRawRows.length) {
    return false;
  }
  for (let i = 0; i < expectedRawRows.length; i += 1) {
    if (serializeRow(expectedRawRows[i]) !== serializeRow(actualRawRows[i])) {
      return false;
    }
  }
  return true;
}

/**
 * Evaluates a student's SQL query against a question from the question bank.
 * @param {string|object} questionOrId
 * @param {string} studentSql
 */
function evaluateQuery(questionOrId, studentSql) {
  const question = typeof questionOrId === 'string'
    ? getQuestionById(questionOrId)
    : questionOrId;

  if (!question) {
    const err = new Error('Question not found');
    err.statusCode = 404;
    throw err;
  }

  const expectedResult = executeReadOnlyQuery(question.expectedSql);

  let studentResult;
  try {
    studentResult = executeReadOnlyQuery(studentSql);
  } catch (err) {
    const isSecurity = Boolean(err.isSecurityError);
    return {
      questionId: question.id,
      concept: question.concept,
      difficulty: question.difficulty,
      isCorrect: false,
      errorType: isSecurity ? 'security_error' : 'execution_error',
      summary: isSecurity
        ? `Security policy blocked query: ${err.message}`
        : `SQL execution error: ${err.message}`,
      expectedColumns: expectedResult.columns,
      actualColumns: [],
      expectedRowCount: expectedResult.rowCount,
      actualRowCount: 0,
      missingRowCount: expectedResult.rowCount,
      extraRowCount: 0,
      missingRowsSample: [],
      extraRowsSample: [],
      executionResult: null,
      executionError: err.message,
    };
  }

  const publicStudentResult = {
    columns: studentResult.displayColumns,
    rows: studentResult.rows,
    rowCount: studentResult.rowCount,
    truncated: studentResult.truncated,
    executionTimeMs: studentResult.executionTimeMs,
  };

  const expectedCols = expectedResult.columns;
  const actualCols = studentResult.columns;

  // 1. Check column count
  if (actualCols.length !== expectedCols.length) {
    return {
      questionId: question.id,
      concept: question.concept,
      difficulty: question.difficulty,
      isCorrect: false,
      errorType: 'column_count_mismatch',
      summary: `Expected ${expectedCols.length} column(s) (${expectedCols.join(', ')}), but your query returned ${actualCols.length} column(s) (${actualCols.join(', ') || 'none'}).`,
      expectedColumns: expectedCols,
      actualColumns: actualCols,
      expectedRowCount: expectedResult.rowCount,
      actualRowCount: studentResult.rowCount,
      missingRowCount: expectedResult.rowCount,
      extraRowCount: studentResult.rowCount,
      missingRowsSample: [],
      extraRowsSample: [],
      executionResult: publicStudentResult,
      executionError: null,
    };
  }

  // 2. Check column names (case-insensitive) if strictColumns
  const columnNamesMatch = expectedCols.every(
    (col, idx) => col.toLowerCase() === (actualCols[idx] || '').toLowerCase()
  );

  // 3. Compare row data
  const multiset = compareMultisetRows(
    expectedCols,
    expectedResult.rawRows,
    studentResult.rawRows
  );

  if (question.strictColumns && !columnNamesMatch) {
    const dataNote = multiset.matchesMultiset
      ? 'Your row values match, so check your column selection or AS aliases.'
      : 'Check both your selected columns/aliases and your row filtering.';
    return {
      questionId: question.id,
      concept: question.concept,
      difficulty: question.difficulty,
      isCorrect: false,
      errorType: 'column_name_mismatch',
      summary: `Expected columns [${expectedCols.join(', ')}], but got [${actualCols.join(', ')}]. ${dataNote}`,
      expectedColumns: expectedCols,
      actualColumns: actualCols,
      expectedRowCount: expectedResult.rowCount,
      actualRowCount: studentResult.rowCount,
      missingRowCount: multiset.missingRowCount,
      extraRowCount: multiset.extraRowCount,
      missingRowsSample: multiset.missingRowsSample,
      extraRowsSample: multiset.extraRowsSample,
      executionResult: publicStudentResult,
      executionError: null,
    };
  }

  // 4. Empty result check
  if (studentResult.rowCount === 0 && expectedResult.rowCount > 0) {
    return {
      questionId: question.id,
      concept: question.concept,
      difficulty: question.difficulty,
      isCorrect: false,
      errorType: 'empty_result',
      summary: `Your query returned 0 rows, while ${expectedResult.rowCount} row(s) were expected. Check your WHERE or JOIN conditions.`,
      expectedColumns: expectedCols,
      actualColumns: actualCols,
      expectedRowCount: expectedResult.rowCount,
      actualRowCount: 0,
      missingRowCount: expectedResult.rowCount,
      extraRowCount: 0,
      missingRowsSample: multiset.missingRowsSample,
      extraRowsSample: [],
      executionResult: publicStudentResult,
      executionError: null,
    };
  }

  // 5. Order-sensitive check when required
  if (question.requireOrder) {
    const orderedMatch = compareOrderedRows(
      expectedResult.rawRows,
      studentResult.rawRows
    );
    if (orderedMatch) {
      return {
        questionId: question.id,
        concept: question.concept,
        difficulty: question.difficulty,
        isCorrect: true,
        errorType: null,
        summary: `Correct! Your query returned all ${expectedResult.rowCount} expected row(s) in the exact required order.`,
        expectedColumns: expectedCols,
        actualColumns: actualCols,
        expectedRowCount: expectedResult.rowCount,
        actualRowCount: studentResult.rowCount,
        missingRowCount: 0,
        extraRowCount: 0,
        missingRowsSample: [],
        extraRowsSample: [],
        executionResult: publicStudentResult,
        executionError: null,
      };
    }

    if (multiset.matchesMultiset) {
      return {
        questionId: question.id,
        concept: question.concept,
        difficulty: question.difficulty,
        isCorrect: false,
        errorType: 'wrong_order',
        summary: `Your query returned the right rows (${studentResult.rowCount}), but in the wrong order. Check your ORDER BY clause (ASC vs DESC).`,
        expectedColumns: expectedCols,
        actualColumns: actualCols,
        expectedRowCount: expectedResult.rowCount,
        actualRowCount: studentResult.rowCount,
        missingRowCount: 0,
        extraRowCount: 0,
        missingRowsSample: [],
        extraRowsSample: [],
        executionResult: publicStudentResult,
        executionError: null,
      };
    }
  } else if (multiset.matchesMultiset) {
    return {
      questionId: question.id,
      concept: question.concept,
      difficulty: question.difficulty,
      isCorrect: true,
      errorType: null,
      summary: `Correct! Your query matched all ${expectedResult.rowCount} expected row(s).`,
      expectedColumns: expectedCols,
      actualColumns: actualCols,
      expectedRowCount: expectedResult.rowCount,
      actualRowCount: studentResult.rowCount,
      missingRowCount: 0,
      extraRowCount: 0,
      missingRowsSample: [],
      extraRowsSample: [],
      executionResult: publicStudentResult,
      executionError: null,
    };
  }

  // 6. Row mismatch
  const isPartial =
    studentResult.rowCount > 0 &&
    multiset.missingRowCount < expectedResult.rowCount;

  return {
    questionId: question.id,
    concept: question.concept,
    difficulty: question.difficulty,
    isCorrect: false,
    errorType: isPartial ? 'partial_match' : 'wrong_rows',
    summary: `Expected ${expectedResult.rowCount} row(s) but got ${studentResult.rowCount}. Missing ${multiset.missingRowCount} expected row(s) and found ${multiset.extraRowCount} unexpected row(s).`,
    expectedColumns: expectedCols,
    actualColumns: actualCols,
    expectedRowCount: expectedResult.rowCount,
    actualRowCount: studentResult.rowCount,
    missingRowCount: multiset.missingRowCount,
    extraRowCount: multiset.extraRowCount,
    missingRowsSample: multiset.missingRowsSample,
    extraRowsSample: multiset.extraRowsSample,
    executionResult: publicStudentResult,
    executionError: null,
  };
}

module.exports = {
  evaluateQuery,
};
