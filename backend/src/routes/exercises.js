
const express = require('express');
const { concepts, getConceptById } = require('../data/concepts');
const { getAllQuestions, getQuestionById } = require('../data/questions');

const {
  getTeachingExampleForExercise,
  getTeachingExampleForConcept,
} = require('../data/teachingExamples');

const { evaluateQuery } = require('../services/queryEvaluator');
const { recordExerciseSubmission } = require('../services/performanceTracker');
const { analyzeMistake } = require('../services/aiAnalyzer');
const { getAppDb } = require('../database/connection');
const { requireBodyFields } = require('../middleware/validateInput');
const { requireAuth, resolveOwnedStudentId } = require('../middleware/auth');

const router = express.Router();

/**
 * Removes sensitive answer information and attaches
 * the teaching example associated with this exercise.
 */
function sanitizeExercise(q, solvedIds = new Set()) {
  const conceptMeta = getConceptById(q.concept);

  // First look for an exercise-specific example.
  // If unavailable, fall back to the original concept example.
  const teachingExample =
    getTeachingExampleForExercise(q.id) ||
    getTeachingExampleForConcept(q.concept);

  return {
    id: q.id,
    title: q.title,
    concept: q.concept,
    conceptName: conceptMeta ? conceptMeta.name : q.concept,
    difficulty: q.difficulty,
    prompt: q.prompt,
    starterSql: q.starterSql,
    hints: q.hints,
    requireOrder: Boolean(q.requireOrder),
    solved: solvedIds.has(q.id),

    teachingExample: teachingExample
      ? {
          id: teachingExample.id,
          title: teachingExample.title,
          datasetName: teachingExample.datasetName,
          question: teachingExample.question,
          query: teachingExample.query,
          explanation: teachingExample.explanation,
          expectedOutput: teachingExample.expectedOutput,
        }
      : null,
  };
}

/**
 * GET /api/exercises
 *
 * Lists all exercises.
 * Supports optional concept and difficulty filters.
 * Includes solved status for authenticated users.
 */
router.get('/', (req, res, next) => {
  try {
    const { concept, difficulty, studentId } = req.query;

    let solvedIds = new Set();

    if (req.user) {
      const ownedId = resolveOwnedStudentId(req);
      const db = getAppDb();

      const solvedRows = db.prepare(`
        SELECT DISTINCT exercise_id
        FROM submissions
        WHERE student_id = ? AND is_correct = 1
      `).all(ownedId);

      solvedIds = new Set(solvedRows.map((r) => r.exercise_id));
    } else if (studentId !== undefined && studentId !== '') {
      const err = new Error(
        'Authentication required to view student-specific exercise progress.'
      );

      err.statusCode = 401;
      return next(err);
    }

    let items = getAllQuestions();

    if (concept) {
      items = items.filter((q) => q.concept === concept);
    }

    if (difficulty) {
      const diffNum = parseInt(difficulty, 10);

      if (!Number.isNaN(diffNum)) {
        items = items.filter((q) => q.difficulty === diffNum);
      }
    }

    res.json({
      concepts,
      exercises: items.map((q) => sanitizeExercise(q, solvedIds)),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/exercises/:id
 *
 * Returns one exercise with its individual teaching example.
 */
router.get('/:id', (req, res, next) => {
  try {
    const question = getQuestionById(req.params.id);

    if (!question) {
      const err = new Error(
        `Exercise '${req.params.id}' not found`
      );

      err.statusCode = 404;
      return next(err);
    }

    let solved = false;

    if (req.user) {
      const ownedId = resolveOwnedStudentId(req);
      const db = getAppDb();

      const solvedRow = db.prepare(`
        SELECT 1
        FROM submissions
        WHERE student_id = ?
          AND exercise_id = ?
          AND is_correct = 1
        LIMIT 1
      `).get(ownedId, question.id);

      solved = Boolean(solvedRow);
    } else if (
      req.query.studentId !== undefined &&
      req.query.studentId !== ''
    ) {
      const err = new Error(
        'Authentication required to view student-specific exercise progress.'
      );

      err.statusCode = 401;
      return next(err);
    }

    res.json({
      exercise: sanitizeExercise(
        question,
        solved ? new Set([question.id]) : new Set()
      ),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/exercises/:id/submit
 *
 * Evaluates the student's SQL query, records the submission,
 * updates mastery, and analyzes incorrect submissions.
 */
router.post(
  '/:id/submit',
  requireAuth,
  requireBodyFields('query'),
  async (req, res, next) => {
    try {
      const question = getQuestionById(req.params.id);

      if (!question) {
        const err = new Error(
          `Exercise '${req.params.id}' not found`
        );

        err.statusCode = 404;
        return next(err);
      }

      const studentId = resolveOwnedStudentId(req);
      const studentQuery = String(req.body.query);

      // 1. Deterministic evaluation
      const evaluation = evaluateQuery(question, studentQuery);

      // 2. Save submission and update mastery
      const persistence = recordExerciseSubmission({
        studentId,
        exerciseId: question.id,
        studentQuery,
        isCorrect: evaluation.isCorrect,
        concept: question.concept,
        difficulty: question.difficulty,
        feedback: evaluation.summary,
      });

      // 3. Analyze incorrect submissions.
      // AI analysis never determines correctness.
      let analysis = null;

      if (!evaluation.isCorrect) {
        analysis = await analyzeMistake({
          studentId,
          questionId: question.id,
          studentQuery,
          evaluation,
          persist: true,
        });
      }

      res.json({
        evaluation,
        submissionId: persistence.submissionId,
        mastery: persistence.mastery,
        analysis,
      });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
