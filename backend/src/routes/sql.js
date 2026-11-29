const express = require('express');
const { executeReadOnlyQuery, getExerciseSchemaMetadata } = require('../services/sqlExecutor');
const { requireBodyFields } = require('../middleware/validateInput');

const router = express.Router();

/**
 * POST /api/sql/execute
 * Executes a validated read-only SELECT query against exercises.db.
 */
router.post('/execute', requireBodyFields('query'), (req, res, next) => {
  try {
    const { query } = req.body;
    const result = executeReadOnlyQuery(query);
    res.json({
      success: true,
      columns: result.displayColumns,
      rows: result.rows,
      rowCount: result.rowCount,
      truncated: result.truncated,
      maxRows: result.maxRows,
      executionTimeMs: result.executionTimeMs,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/sql/schema
 * Returns schema metadata for the sample employee database (exercises.db).
 */
router.get('/schema', (req, res, next) => {
  try {
    const schema = getExerciseSchemaMetadata();
    res.json(schema);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
