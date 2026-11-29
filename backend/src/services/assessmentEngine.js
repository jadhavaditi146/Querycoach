/**
 * Smart Diagnostic & Post-Assessment Engine.
 * - Concept-mapped question selection (covers all 7 concepts)
 * - Non-repeating questions on retakes / post-assessments
 * - Deterministic automatic SQL evaluation & scoring
 * - Concept-wise score breakdown & pre/post comparison
 */

const { getAppDb } = require('../database/connection');
const { concepts } = require('../data/concepts');
const { getQuestionsByConcept, getQuestionById } = require('../data/questions');
const { evaluateQuery } = require('./queryEvaluator');
const { detectMisconceptionPattern } = require('./fallbackAnalyzer');
const {
  getStudentOrThrow,
  refreshConceptMastery,
  recordMisconception,
} = require('./performanceTracker');

function sanitizeQuestionForClient(q, conceptName) {
  return {
    id: q.id,
    title: q.title,
    concept: q.concept,
    conceptName,
    difficulty: q.difficulty,
    prompt: q.prompt,
    starterSql: q.starterSql,
    hints: q.hints,
  };
}

/**
 * Starts a new assessment ('diagnostic', 'practice', or 'post').
 * Selects 1 question per concept, avoiding previously seen assessment questions for this student.
 */
function startAssessment(studentId = 1, type = 'diagnostic') {
  getStudentOrThrow(studentId);
  const validTypes = ['diagnostic', 'practice', 'post'];
  if (!validTypes.includes(type)) {
    const err = new Error(`Invalid assessment type '${type}'. Must be one of: ${validTypes.join(', ')}`);
    err.statusCode = 400;
    throw err;
  }

  const db = getAppDb();

  // Previously answered question IDs by this student across assessments
  const seenRows = db.prepare(`
    SELECT DISTINCT aa.question_id
    FROM assessment_answers aa
    JOIN assessments a ON a.id = aa.assessment_id
    WHERE a.student_id = ?
  `).all(studentId);
  const seenQuestionIds = new Set(seenRows.map((r) => r.question_id));

  // If there is an incomplete assessment of the same type, we still create a fresh set or allow fresh start
  const selectedQuestions = [];

  for (const concept of concepts) {
    const pool = getQuestionsByConcept(concept.id);
    if (pool.length === 0) continue;

    // Prioritize unseen questions; for diagnostic prefer diff 1-2, for post prefer diff 2-3
    const unseen = pool.filter((q) => !seenQuestionIds.has(q.id));
    const candidates = unseen.length > 0 ? unseen : pool;

    const preferredSorted = [...candidates].sort((a, b) => {
      if (type === 'post') {
        return b.difficulty - a.difficulty;
      }
      // Diagnostic: prefer moderate difficulty (2, then 1, then 3)
      const rank = (d) => (d === 2 ? 0 : d === 1 ? 1 : 2);
      return rank(a.difficulty) - rank(b.difficulty);
    });

    selectedQuestions.push(sanitizeQuestionForClient(preferredSorted[0], concept.name));
  }

  const info = db.prepare(`
    INSERT INTO assessments (student_id, type, score, total)
    VALUES (?, ?, 0, ?)
  `).run(studentId, type, selectedQuestions.length);

  return {
    assessmentId: info.lastInsertRowid,
    studentId,
    type,
    total: selectedQuestions.length,
    questions: selectedQuestions,
  };
}

/**
 * Submits all answers for an assessment, scores deterministically,
 * updates concept mastery, records misconceptions, and returns concept-wise breakdown.
 */
function submitAssessment(assessmentId, answers) {
  const db = getAppDb();
  const assessment = db.prepare('SELECT * FROM assessments WHERE id = ?').get(assessmentId);

  if (!assessment) {
    const err = new Error(`Assessment ${assessmentId} not found`);
    err.statusCode = 404;
    throw err;
  }

  if (assessment.completed_at) {
    const err = new Error(`Assessment ${assessmentId} has already been submitted`);
    err.statusCode = 409;
    throw err;
  }

  if (!Array.isArray(answers) || answers.length === 0) {
    const err = new Error('Assessment submission must include a non-empty answers array');
    err.statusCode = 400;
    throw err;
  }

  const results = [];
  const conceptStats = new Map();
  let totalScore = 0;

  const insertAnswer = db.prepare(`
    INSERT INTO assessment_answers (assessment_id, question_id, student_query, is_correct, concept, time_spent)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const seenQuestionIds = new Set();

  for (const ans of answers) {
    const questionId = ans?.questionId;
    if (!questionId || seenQuestionIds.has(questionId)) continue;
    seenQuestionIds.add(questionId);

    const question = getQuestionById(questionId);
    if (!question) {
      const err = new Error(`Unknown questionId '${questionId}' in assessment submission`);
      err.statusCode = 400;
      throw err;
    }

    const studentQuery = typeof ans.studentQuery === 'string' ? ans.studentQuery : '';
    const timeSpent = Number.isFinite(Number(ans.timeSpent)) ? Math.max(0, Math.round(Number(ans.timeSpent))) : 0;

    const evaluation = studentQuery.trim()
      ? evaluateQuery(question, studentQuery)
      : {
          questionId: question.id,
          concept: question.concept,
          difficulty: question.difficulty,
          isCorrect: false,
          errorType: 'empty_submission',
          summary: 'No SQL query was submitted for this question.',
          expectedColumns: [],
          actualColumns: [],
          expectedRowCount: 0,
          actualRowCount: 0,
          executionError: null,
        };

    if (evaluation.isCorrect) {
      totalScore += 1;
    } else if (studentQuery.trim()) {
      const pattern = detectMisconceptionPattern(question, studentQuery, evaluation);
      recordMisconception({
        studentId: assessment.student_id,
        concept: question.concept,
        exerciseId: question.id,
        studentQuery,
        misconceptionType: pattern.misconceptionType,
        explanation: pattern.explanation,
      });
    }

    insertAnswer.run(
      assessmentId,
      question.id,
      studentQuery,
      evaluation.isCorrect ? 1 : 0,
      question.concept,
      timeSpent
    );

    const existing = conceptStats.get(question.concept) || { total: 0, correct: 0 };
    existing.total += 1;
    if (evaluation.isCorrect) existing.correct += 1;
    conceptStats.set(question.concept, existing);

    results.push({
      questionId: question.id,
      title: question.title,
      concept: question.concept,
      isCorrect: evaluation.isCorrect,
      errorType: evaluation.errorType,
      summary: evaluation.summary,
      studentQuery,
    });
  }

  const totalQuestions = results.length;
  db.prepare(`
    UPDATE assessments
    SET score = ?, total = ?, completed_at = datetime('now')
    WHERE id = ?
  `).run(totalScore, totalQuestions, assessmentId);

  // Refresh concept mastery for every covered concept
  const conceptBreakdown = [];
  for (const concept of concepts) {
    const stat = conceptStats.get(concept.id);
    if (!stat) continue;
    const mastery = refreshConceptMastery(assessment.student_id, concept.id);
    const scorePct = Math.round((stat.correct / stat.total) * 100);
    conceptBreakdown.push({
      concept: concept.id,
      name: concept.name,
      correct: stat.correct,
      total: stat.total,
      percentage: scorePct,
      isWeak: scorePct < 100,
      updatedMastery: mastery.masteryLevel,
    });
  }

  const weakConcepts = conceptBreakdown.filter((c) => c.isWeak);
  const percentage = totalQuestions > 0 ? Math.round((totalScore / totalQuestions) * 100) : 0;

  return {
    assessmentId,
    studentId: assessment.student_id,
    type: assessment.type,
    score: totalScore,
    total: totalQuestions,
    percentage,
    conceptBreakdown,
    weakConcepts,
    results,
  };
}

/**
 * Lists completed and in-progress assessments for a student.
 */
function getAssessmentHistory(studentId = 1) {
  getStudentOrThrow(studentId);
  const db = getAppDb();

  const rows = db.prepare(`
    SELECT id, student_id, type, score, total, started_at, completed_at
    FROM assessments
    WHERE student_id = ? AND completed_at IS NOT NULL
    ORDER BY completed_at DESC, id DESC
  `).all(studentId);

  return rows.map((row) => {
    const answers = db.prepare(`
      SELECT aa.question_id, aa.concept, aa.is_correct, aa.time_spent, aa.student_query
      FROM assessment_answers aa
      WHERE aa.assessment_id = ?
      ORDER BY aa.id ASC
    `).all(row.id);

    return {
      ...row,
      percentage: row.total > 0 ? Math.round((row.score / row.total) * 100) : 0,
      answers: answers.map((a) => ({
        ...a,
        isCorrect: a.is_correct === 1,
      })),
    };
  });
}

module.exports = {
  startAssessment,
  submitAssessment,
  getAssessmentHistory,
};
