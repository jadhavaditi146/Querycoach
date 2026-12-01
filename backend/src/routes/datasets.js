const express = require('express');
const {
  previewCsvDataset,
  importCsvDataset,
  listUserDatasets,
  getUserDatasetSchema,
  renameUserDataset,
  deleteUserDataset,
  executeUserDatasetQuery,
} = require('../services/datasetService');
const { requireAuth } = require('../middleware/auth');
const { requireBodyFields, requireIntParam } = require('../middleware/validateInput');

const router = express.Router();

router.use(requireAuth);

/**
 * GET /api/datasets
 * Lists datasets owned by the authenticated user.
 */
router.get('/', (req, res, next) => {
  try {
    const datasets = listUserDatasets(req.user.id);
    res.json({ datasets });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/datasets/preview
 * Parses and validates CSV text, detecting column names, types, and preview rows.
 */
router.post('/preview', requireBodyFields('csvContent'), (req, res, next) => {
  try {
    const preview = previewCsvDataset({
      csvContent: req.body.csvContent,
      fileName: req.body.fileName,
    });
    res.json(preview);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/datasets/import
 * Imports validated CSV rows into the authenticated user's isolated SQLite database.
 */
router.post('/import', requireBodyFields('csvContent', 'tableName'), (req, res, next) => {
  try {
    const dataset = importCsvDataset({
      userId: req.user.id,
      csvContent: req.body.csvContent,
      tableName: req.body.tableName,
      datasetName: req.body.datasetName,
    });
    res.status(201).json({ dataset });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/datasets/:id/schema
 */
router.get('/:id/schema', requireIntParam('id'), (req, res, next) => {
  try {
    const schema = getUserDatasetSchema(req.user.id, req.params.id);
    res.json(schema);
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/datasets/:id
 * Renames dataset display name and/or table name safely.
 */
router.patch('/:id', requireIntParam('id'), (req, res, next) => {
  try {
    const dataset = renameUserDataset(req.user.id, req.params.id, {
      datasetName: req.body?.datasetName,
      tableName: req.body?.tableName,
    });
    res.json({ dataset });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/datasets/:id
 */
router.delete('/:id', requireIntParam('id'), (req, res, next) => {
  try {
    const result = deleteUserDataset(req.user.id, req.params.id);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/datasets/:id/execute
 * Executes a validated read-only SQL query against the user's isolated dataset DB.
 */
router.post('/:id/execute', requireIntParam('id'), requireBodyFields('query'), (req, res, next) => {
  try {
    const result = executeUserDatasetQuery(req.user.id, req.params.id, req.body.query);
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

module.exports = router;
