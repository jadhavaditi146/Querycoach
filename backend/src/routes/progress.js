const express = require('express');
const {
  getStudentProgress,
  getLearningAnalytics,
} = require('../services/performanceTracker');
const { detectWeaknesses } = require('../services/weaknessDetector');
const { requireAuth, resolveOwnedStudentId } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

/**
 * GET /api/progress
 */
router.get('/', (req, res, next) => {
  try {
    const studentId = resolveOwnedStudentId(req);
    const progress = getStudentProgress(studentId);
    const weaknesses = detectWeaknesses(studentId);
    res.json({
      ...progress,
      weakConcepts: weaknesses.weakConcepts,
      unstartedConcepts: weaknesses.unstartedConcepts,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/progress/analytics
 */
router.get('/analytics', (req, res, next) => {
  try {
    const studentId = resolveOwnedStudentId(req);
    const analytics = getLearningAnalytics(studentId);
    res.json(analytics);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/progress/students
 * Only exposes the authenticated learner's own profile (prevents cross-user enumeration).
 */
router.get('/students', (req, res) => {
  res.json({ students: [req.user] });
});

module.exports = router;
