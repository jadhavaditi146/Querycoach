const express = require('express');
const { analyzeMistake } = require('../services/aiAnalyzer');
const { requireBodyFields } = require('../middleware/validateInput');
const { requireAuth, resolveOwnedStudentId } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

/**
 * POST /api/analyze
 * Analyzes a student's incorrect SQL attempt using deterministic evaluator evidence
 * and Gemini AI (with deterministic fallback).
 */
router.post('/', requireBodyFields('questionId', 'query'), async (req, res, next) => {
  try {
    const studentId = resolveOwnedStudentId(req);
    const { questionId, query, persist = false } = req.body;

    const result = await analyzeMistake({
      studentId,
      questionId,
      studentQuery: String(query),
      persist: Boolean(persist),
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
