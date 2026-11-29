const express = require('express');
const {
  startAssessment,
  submitAssessment,
  getAssessmentHistory,
} = require('../services/assessmentEngine');
const { getLearningAnalytics } = require('../services/performanceTracker');
const { requireBodyFields, requireIntParam } = require('../middleware/validateInput');

const router = express.Router();

/**
 * POST /api/assessments/start
 */
router.post('/start', (req, res, next) => {
  try {
    const body = req.body || {};
    const studentId = parseInt(body.studentId, 10) || 1;
    const type = body.type || 'diagnostic';
    const assessment = startAssessment(studentId, type);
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
    const studentId = parseInt(req.query.studentId, 10) || 1;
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
    const studentId = parseInt(req.query.studentId, 10) || 1;
    const analytics = getLearningAnalytics(studentId);
    res.json({ prePostComparison: analytics.prePostComparison });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
