const express = require('express');
const {
  startAssessment,
  submitAssessment,
  getAssessmentHistory,
} = require('../services/assessmentEngine');
const { getAppDb } = require('../database/connection');
const { getLearningAnalytics } = require('../services/performanceTracker');
const { requireBodyFields, requireIntParam } = require('../middleware/validateInput');
const { requireAuth, resolveOwnedStudentId } = require('../middleware/auth');
const { createError } = require('../middleware/errorHandler');

const router = express.Router();

router.use(requireAuth);

/**
 * POST /api/assessments/start
 */
router.post('/start', (req, res, next) => {
  try {
    const studentId = resolveOwnedStudentId(req);
    const body = req.body || {};
    const type = body.type || 'diagnostic';
    const concept = body.concept || null;
    const assessment = startAssessment(studentId, type, { concept });
    res.status(201).json(assessment);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/assessments/:id/submit
 */
router.post('/:id/submit', requireIntParam('id'), requireBodyFields('answers'), (req, res, next) => {
  try {
    const db = getAppDb();
    const row = db.prepare('SELECT id, student_id FROM assessments WHERE id = ?').get(req.params.id);
    if (!row) {
      return next(createError(404, `Assessment ${req.params.id} not found`));
    }
    if (row.student_id !== req.user.id) {
      return next(createError(403, 'Access denied: you do not own this assessment.'));
    }
    const result = submitAssessment(req.params.id, req.body.answers);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/assessments/history
 */
router.get('/history', (req, res, next) => {
  try {
    const studentId = resolveOwnedStudentId(req);
    const history = getAssessmentHistory(studentId);
    res.json({ assessments: history });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/assessments/comparison
 */
router.get('/comparison', (req, res, next) => {
  try {
    const studentId = resolveOwnedStudentId(req);
    const analytics = getLearningAnalytics(studentId);
    res.json({ prePostComparison: analytics.prePostComparison });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
