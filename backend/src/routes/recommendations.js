const express = require('express');
const { getRecommendations } = require('../services/recommendationEngine');
const { concepts } = require('../data/concepts');
const { lessonContentByConcept } = require('../data/lessons');
const { getQuestionsByConcept } = require('../data/questions');
const { getStudentProgress } = require('../services/performanceTracker');

const router = express.Router();

/**
 * GET /api/recommendations
 */
router.get('/', (req, res, next) => {
  try {
    const studentId = parseInt(req.query.studentId, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 5, 10);
    const data = getRecommendations(studentId, limit);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/recommendations/lessons
 * Returns structured lessons for all 7 concepts, enriched with real student mastery & related exercises.
 */
router.get('/lessons', (req, res, next) => {
  try {
    const studentId = parseInt(req.query.studentId, 10) || 1;
    const progress = getStudentProgress(studentId);
    const masteryMap = new Map(progress.conceptProgress.map((c) => [c.concept, c]));

    const lessons = concepts.map((c) => {
      const content = lessonContentByConcept[c.id] || {};
      const mastery = masteryMap.get(c.id);
      const exercises = getQuestionsByConcept(c.id).map((q) => ({
        id: q.id,
        title: q.title,
        difficulty: q.difficulty,
      }));

      return {
        ...c,
        ...content,
        masteryLevel: mastery ? mastery.masteryLevel : 0,
        status: mastery ? mastery.status : 'not_started',
        totalAttempts: mastery ? mastery.totalAttempts : 0,
        exercises,
      };
    });

    res.json({ lessons });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
