const express = require('express');
const {
  getStudentProgress,
  getLearningAnalytics,
  listStudents,
  createStudent,
} = require('../services/performanceTracker');
const { detectWeaknesses } = require('../services/weaknessDetector');
const { requireBodyFields } = require('../middleware/validateInput');

const router = express.Router();

/**
 * GET /api/progress
 */
router.get('/', (req, res, next) => {
  try {
    const studentId = parseInt(req.query.studentId, 10) || 1;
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
    const studentId = parseInt(req.query.studentId, 10) || 1;
    const analytics = getLearningAnalytics(studentId);
    res.json(analytics);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/progress/students
 */
router.get('/students', (req, res, next) => {
  try {
    res.json({ students: listStudents() });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/progress/students
 */
router.post('/students', requireBodyFields('name'), (req, res, next) => {
  try {
    const student = createStudent(req.body.name);
    res.status(201).json({ student });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
