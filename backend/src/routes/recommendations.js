const express = require('express');
const { getRecommendations } = require('../services/recommendationEngine');
const { concepts } = require('../data/concepts');
const { lessonContentByConcept } = require('../data/lessons');
const { getQuestionsByConcept } = require('../data/questions');
const { getAppDb } = require('../database/connection');
const { getStudentProgress } = require('../services/performanceTracker');
const { requireAuth, resolveOwnedStudentId } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

/**
 * GET /api/recommendations
 */
router.get('/', (req, res, next) => {
  try {
    const studentId = resolveOwnedStudentId(req);
    const limit = Math.min(parseInt(req.query.limit, 10) || 5, 10);
    const data = getRecommendations(studentId, limit);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/recommendations/lessons
 * Returns structured lessons for all SQL concepts, enriched with real student mastery & related exercises.
 */
router.get('/lessons', (req, res, next) => {
  try {
    const studentId = resolveOwnedStudentId(req);
    const progress = getStudentProgress(studentId);
    const masteryMap = new Map(progress.conceptProgress.map((c) => [c.concept, c]));

    const db = getAppDb();
    const solvedRows = db.prepare(`
      SELECT DISTINCT exercise_id
      FROM submissions
      WHERE student_id = ? AND is_correct = 1
    `).all(studentId);
    const solvedSet = new Set(solvedRows.map((r) => r.exercise_id));

    const lessons = concepts.map((c) => {
      const content = lessonContentByConcept[c.id] || {};
      const mastery = masteryMap.get(c.id);
      const exercises = getQuestionsByConcept(c.id).map((q) => ({
        id: q.id,
        title: q.title,
        difficulty: q.difficulty,
        solved: solvedSet.has(q.id),
      }));
      const solvedCount = exercises.filter((e) => e.solved).length;
      const isCompleted =
        mastery?.status === 'mastered' ||
        (exercises.length > 0 && solvedCount >= exercises.length);

      return {
        ...c,
        ...content,
        masteryLevel: mastery ? mastery.masteryLevel : 0,
        status: mastery ? mastery.status : 'not_started',
        totalAttempts: mastery ? mastery.totalAttempts : 0,
        solvedCount,
        totalExercises: exercises.length,
        isCompleted,
        exercises,
      };
    });

    res.json({ lessons });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
