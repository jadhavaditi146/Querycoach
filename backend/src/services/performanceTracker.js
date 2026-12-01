/**
 * Student Performance Tracking Service.
 * All metrics are computed strictly from real database records in querycoach.db.
 */

const { getAppDb } = require('../database/connection');
const { concepts, getConceptById } = require('../data/concepts');
const { getQuestionsByConcept } = require('../data/questions');

/**
 * Computes weighted mastery (0-100) for a concept from attempt history.
 * Weights recent attempts more heavily while respecting sample confidence.
 */
function calculateWeightedMastery(attempts) {
  if (!attempts || attempts.length === 0) return 0;

  // attempts ordered oldest -> newest
  const total = attempts.length;
  let weightedCorrect = 0;
  let weightSum = 0;

  for (let i = 0; i < total; i += 1) {
    // Exponential recency weight: newer attempts weigh more
    const recencyWeight = 1 + (i / Math.max(total - 1, 1)) * 1.5;
    const difficultyWeight = 1 + ((attempts[i].difficulty || 1) - 1) * 0.15;
    const w = recencyWeight * difficultyWeight;
    weightSum += w;
    if (attempts[i].is_correct) {
      weightedCorrect += w;
    }
  }

  const rawScore = (weightedCorrect / weightSum) * 100;

  // Apply gentle confidence factor for single-attempt concepts so 1/1 easy doesn't instantly show 100% mastered
  const confidenceFactor = total === 1 ? 0.75 : total === 2 ? 0.9 : 1.0;
  return Math.round(Math.min(100, Math.max(0, rawScore * confidenceFactor)));
}

/**
 * Ensures student exists, returning student record.
 */
function getStudentOrThrow(studentId = 1) {
  const db = getAppDb();
  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
  if (!student) {
    const err = new Error(`Student with id ${studentId} not found`);
    err.statusCode = 404;
    throw err;
  }
  return student;
}

function listStudents() {
  const db = getAppDb();
  return db.prepare('SELECT id, name, created_at FROM students ORDER BY id ASC').all();
}

function createStudent(name) {
  const db = getAppDb();
  const trimmed = String(name || '').trim();
  if (!trimmed) {
    const err = new Error('Student name is required');
    err.statusCode = 400;
    throw err;
  }
  const nextId = Math.max(
    db.prepare('SELECT COALESCE(MAX(id), 0) AS maxId FROM students').get().maxId,
    db.prepare('SELECT COALESCE(MAX(id), 0) AS maxId FROM users').get().maxId
  ) + 1;
  db.prepare('INSERT INTO students (id, name) VALUES (?, ?)').run(nextId, trimmed);
  db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, password_hash, is_guest)
    VALUES (?, ?, ?, '!legacy_profile!', 0)
  `).run(nextId, trimmed, `learner_${nextId}@querycoach.local`);
  return db.prepare('SELECT id, name, created_at FROM students WHERE id = ?').get(nextId);
}

/**
 * Recomputes and upserts concept_mastery for a given student & concept
 * combining both exercise submissions and assessment answers.
 */
function refreshConceptMastery(studentId, concept) {
  const db = getAppDb();

  const subAttempts = db.prepare(`
    SELECT is_correct, difficulty, created_at AS ts
    FROM submissions
    WHERE student_id = ? AND concept = ?
    ORDER BY created_at ASC, id ASC
  `).all(studentId, concept);

  const assessAttempts = db.prepare(`
    SELECT aa.is_correct, 2 AS difficulty, COALESCE(a.completed_at, a.started_at) AS ts
    FROM assessment_answers aa
    JOIN assessments a ON a.id = aa.assessment_id
    WHERE a.student_id = ? AND aa.concept = ? AND a.completed_at IS NOT NULL
    ORDER BY ts ASC, aa.id ASC
  `).all(studentId, concept);

  const allAttempts = [...assessAttempts, ...subAttempts].sort((a, b) =>
    String(a.ts).localeCompare(String(b.ts))
  );

  const totalAttempts = allAttempts.length;
  const correctAttempts = allAttempts.filter((a) => a.is_correct === 1).length;
  const masteryLevel = calculateWeightedMastery(allAttempts);
  const lastAttemptAt = totalAttempts > 0 ? allAttempts[totalAttempts - 1].ts : null;

  db.prepare(`
    INSERT INTO concept_mastery (student_id, concept, mastery_level, total_attempts, correct_attempts, last_attempt_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(student_id, concept) DO UPDATE SET
      mastery_level = excluded.mastery_level,
      total_attempts = excluded.total_attempts,
      correct_attempts = excluded.correct_attempts,
      last_attempt_at = excluded.last_attempt_at
  `).run(studentId, concept, masteryLevel, totalAttempts, correctAttempts, lastAttemptAt);

  return {
    concept,
    masteryLevel,
    totalAttempts,
    correctAttempts,
    lastAttemptAt,
  };
}

/**
 * Records or updates a recent learning session (30-minute activity window per concept).
 */
function recordLearningSessionActivity(studentId, concept, completedDelta = 0) {
  const db = getAppDb();
  const recentSession = db.prepare(`
    SELECT id
    FROM learning_sessions
    WHERE student_id = ?
      AND focus_concept = ?
      AND COALESCE(ended_at, started_at) >= datetime('now', '-30 minutes')
    ORDER BY id DESC
    LIMIT 1
  `).get(studentId, concept);

  if (recentSession) {
    db.prepare(`
      UPDATE learning_sessions
      SET exercises_completed = exercises_completed + ?,
          ended_at = datetime('now')
      WHERE id = ?
    `).run(completedDelta, recentSession.id);
    return recentSession.id;
  }

  const info = db.prepare(`
    INSERT INTO learning_sessions (student_id, focus_concept, exercises_completed, ended_at)
    VALUES (?, ?, ?, datetime('now'))
  `).run(studentId, concept, completedDelta);
  return info.lastInsertRowid;
}

/**
 * Records an exercise submission and updates concept mastery.
 */
function recordExerciseSubmission({
  studentId = 1,
  exerciseId,
  studentQuery,
  isCorrect,
  concept,
  difficulty = 1,
  feedback = '',
}) {
  getStudentOrThrow(studentId);
  const db = getAppDb();

  const info = db.prepare(`
    INSERT INTO submissions (student_id, exercise_id, student_query, is_correct, concept, difficulty, feedback)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(studentId, exerciseId, studentQuery, isCorrect ? 1 : 0, concept, difficulty, feedback);

  recordLearningSessionActivity(studentId, concept, isCorrect ? 1 : 0);
  const mastery = refreshConceptMastery(studentId, concept);

  return {
    submissionId: info.lastInsertRowid,
    mastery,
  };
}

/**
 * Records a misconception occurrence for analytics & adaptive learning.
 */
function recordMisconception({
  studentId = 1,
  concept,
  exerciseId = null,
  studentQuery = null,
  misconceptionType,
  explanation,
}) {
  getStudentOrThrow(studentId);
  const db = getAppDb();

  const info = db.prepare(`
    INSERT INTO misconceptions (student_id, concept, exercise_id, student_query, misconception_type, explanation)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(studentId, concept, exerciseId, studentQuery, misconceptionType, explanation);

  return info.lastInsertRowid;
}

/**
 * Returns comprehensive real-DB progress summary for a student.
 */
function getStudentProgress(studentId = 1) {
  const student = getStudentOrThrow(studentId);
  const db = getAppDb();

  const masteryRows = db.prepare(`
    SELECT concept, mastery_level, total_attempts, correct_attempts, last_attempt_at
    FROM concept_mastery
    WHERE student_id = ?
  `).all(studentId);

  const masteryByConcept = new Map(masteryRows.map((r) => [r.concept, r]));

  const conceptProgress = concepts.map((c) => {
    const row = masteryByConcept.get(c.id);
    const totalAttempts = row ? row.total_attempts : 0;
    const correctAttempts = row ? row.correct_attempts : 0;
    const masteryLevel = row ? row.mastery_level : 0;
    const accuracy = totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;

    return {
      concept: c.id,
      name: c.name,
      order: c.order,
      masteryLevel,
      totalAttempts,
      correctAttempts,
      accuracy,
      lastAttemptAt: row ? row.last_attempt_at : null,
      status: totalAttempts === 0
        ? 'not_started'
        : masteryLevel >= 80 && totalAttempts >= 2
          ? 'mastered'
          : masteryLevel >= 60
            ? 'developing'
            : 'weak',
    };
  });

  const submissionStats = db.prepare(`
    SELECT
      COUNT(*) AS totalSubmissions,
      COALESCE(SUM(is_correct), 0) AS correctSubmissions,
      COUNT(DISTINCT CASE WHEN is_correct = 1 THEN exercise_id END) AS solvedExercises
    FROM submissions
    WHERE student_id = ?
  `).get(studentId);

  const recentSubmissions = db.prepare(`
    SELECT id, exercise_id, student_query, is_correct, concept, difficulty, feedback, created_at
    FROM submissions
    WHERE student_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT 10
  `).all(studentId);

  const completedAssessments = db.prepare(`
    SELECT id, type, score, total, started_at, completed_at
    FROM assessments
    WHERE student_id = ? AND completed_at IS NOT NULL
    ORDER BY completed_at ASC, id ASC
  `).all(studentId);

  const diagnosticCount = completedAssessments.filter((a) => a.type === 'diagnostic').length;
  const postCount = completedAssessments.filter((a) => a.type === 'post').length;

  const attemptedConcepts = conceptProgress.filter((c) => c.totalAttempts > 0);
  const overallMastery = attemptedConcepts.length > 0
    ? Math.round(conceptProgress.reduce((sum, c) => sum + c.masteryLevel, 0) / concepts.length)
    : 0;

  const misconceptionCount = db.prepare(`
    SELECT COUNT(*) AS count FROM misconceptions WHERE student_id = ?
  `).get(studentId).count;

  const recentMisconceptions = db.prepare(`
    SELECT id, concept, exercise_id, student_query, misconception_type, explanation, created_at
    FROM misconceptions
    WHERE student_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT 5
  `).all(studentId);

  const sessionCount = db.prepare(`
    SELECT COUNT(*) AS count FROM learning_sessions WHERE student_id = ?
  `).get(studentId).count;

  const solvedExerciseRows = db.prepare(`
    SELECT DISTINCT exercise_id FROM submissions WHERE student_id = ? AND is_correct = 1
  `).all(studentId);
  const solvedExerciseSet = new Set(solvedExerciseRows.map((r) => r.exercise_id));

  const modulesCompleted = conceptProgress.filter((cp) => {
    if (cp.status === 'mastered') return true;
    const pool = getQuestionsByConcept(cp.concept);
    return pool.length > 0 && pool.every((q) => solvedExerciseSet.has(q.id));
  }).length;

  const importedDatasets = db.prepare(`
    SELECT id, dataset_name, table_name, row_count, created_at
    FROM user_datasets
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT 10
  `).all(studentId);

  const importedDatasetsCount = db.prepare(`
    SELECT COUNT(*) AS count FROM user_datasets WHERE user_id = ?
  `).get(studentId).count;

  const hasActivity =
    submissionStats.totalSubmissions > 0 || completedAssessments.length > 0;

  return {
    student,
    hasActivity,
    hasCompletedDiagnostic: diagnosticCount > 0,
    summary: {
      overallMastery,
      conceptsMastered: conceptProgress.filter((c) => c.status === 'mastered').length,
      modulesCompleted,
      totalConcepts: concepts.length,
      totalSubmissions: submissionStats.totalSubmissions,
      correctSubmissions: submissionStats.correctSubmissions,
      solvedExercises: submissionStats.solvedExercises,
      assessmentsCompleted: completedAssessments.length,
      diagnosticCount,
      postCount,
      misconceptionCount,
      sessionCount,
      importedDatasetsCount,
    },
    conceptProgress,
    recentSubmissions: recentSubmissions.map((s) => ({
      ...s,
      isCorrect: s.is_correct === 1,
      conceptName: getConceptById(s.concept)?.name || s.concept,
    })),
    recentMisconceptions: recentMisconceptions.map((m) => ({
      ...m,
      conceptName: getConceptById(m.concept)?.name || m.concept,
    })),
    importedDatasets: importedDatasets.map((d) => ({
      id: d.id,
      datasetName: d.dataset_name,
      tableName: d.table_name,
      rowCount: d.row_count,
      createdAt: d.created_at,
    })),
    assessments: completedAssessments,
  };
}

/**
 * Returns real DB analytics series for Recharts visualizations.
 */
function getLearningAnalytics(studentId = 1) {
  const progress = getStudentProgress(studentId);
  const db = getAppDb();

  // Chronological accuracy trend from submissions + completed assessments
  const submissionTimeline = db.prepare(`
    SELECT id, exercise_id AS label, concept, is_correct, created_at AS timestamp, 'practice' AS source
    FROM submissions
    WHERE student_id = ?
    ORDER BY created_at ASC, id ASC
  `).all(studentId);

  const assessmentTimeline = db.prepare(`
    SELECT id, type, score, total, completed_at AS timestamp
    FROM assessments
    WHERE student_id = ? AND completed_at IS NOT NULL
    ORDER BY completed_at ASC, id ASC
  `).all(studentId);

  // Rolling accuracy points across submissions
  let cumulativeCorrect = 0;
  const accuracyTrend = submissionTimeline.map((item, idx) => {
    cumulativeCorrect += item.is_correct ? 1 : 0;
    return {
      attempt: idx + 1,
      label: `#${idx + 1} (${item.label})`,
      concept: item.concept,
      isCorrect: item.is_correct === 1,
      cumulativeAccuracy: Math.round((cumulativeCorrect / (idx + 1)) * 100),
      timestamp: item.timestamp,
    };
  });

  // Misconceptions grouped by type and concept
  const misconceptionPatterns = db.prepare(`
    SELECT misconception_type AS type, concept, COUNT(*) AS count, MAX(created_at) AS lastSeen
    FROM misconceptions
    WHERE student_id = ?
    GROUP BY misconception_type, concept
    ORDER BY count DESC, lastSeen DESC
  `).all(studentId);

  const recentMisconceptions = db.prepare(`
    SELECT id, concept, exercise_id, student_query, misconception_type, explanation, created_at
    FROM misconceptions
    WHERE student_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT 10
  `).all(studentId);

  // Pre vs Post Assessment comparison
  const preAssessment = assessmentTimeline.find((a) => a.type === 'diagnostic') || null;
  const postCandidates = assessmentTimeline.filter((a) => a.type === 'post');
  const latestPost = postCandidates.length > 0
    ? postCandidates[postCandidates.length - 1]
    : assessmentTimeline.length > 1
      ? assessmentTimeline[assessmentTimeline.length - 1]
      : null;

  let prePostComparison = null;
  if (preAssessment) {
    const getConceptScoresForAssessment = (assessmentId) => {
      const rows = db.prepare(`
        SELECT concept, COUNT(*) AS total, SUM(is_correct) AS correct
        FROM assessment_answers
        WHERE assessment_id = ?
        GROUP BY concept
      `).all(assessmentId);
      return new Map(rows.map((r) => [r.concept, r]));
    };

    const preMap = getConceptScoresForAssessment(preAssessment.id);
    const postMap = latestPost ? getConceptScoresForAssessment(latestPost.id) : new Map();

    const prePct = preAssessment.total > 0
      ? Math.round((preAssessment.score / preAssessment.total) * 100)
      : 0;
    const postPct = latestPost && latestPost.total > 0
      ? Math.round((latestPost.score / latestPost.total) * 100)
      : null;

    prePostComparison = {
      preAssessment: {
        id: preAssessment.id,
        type: preAssessment.type,
        score: preAssessment.score,
        total: preAssessment.total,
        percentage: prePct,
        completedAt: preAssessment.completed_at,
      },
      postAssessment: latestPost
        ? {
            id: latestPost.id,
            type: latestPost.type,
            score: latestPost.score,
            total: latestPost.total,
            percentage: postPct,
            completedAt: latestPost.completed_at,
          }
        : null,
      overallGain: postPct !== null ? postPct - prePct : null,
      byConcept: concepts.map((c) => {
        const pre = preMap.get(c.id);
        const post = postMap.get(c.id);
        const preScorePct = pre && pre.total > 0 ? Math.round((pre.correct / pre.total) * 100) : null;
        const postScorePct = post && post.total > 0 ? Math.round((post.correct / post.total) * 100) : null;
        return {
          concept: c.id,
          name: c.name,
          preScore: preScorePct,
          postScore: postScorePct,
          delta: preScorePct !== null && postScorePct !== null ? postScorePct - preScorePct : null,
        };
      }),
    };
  }

  return {
    student: progress.student,
    hasActivity: progress.hasActivity,
    summary: progress.summary,
    conceptMastery: progress.conceptProgress,
    accuracyTrend,
    assessmentHistory: assessmentTimeline.map((a) => ({
      ...a,
      percentage: a.total > 0 ? Math.round((a.score / a.total) * 100) : 0,
    })),
    misconceptionPatterns: misconceptionPatterns.map((m) => ({
      ...m,
      conceptName: getConceptById(m.concept)?.name || m.concept,
    })),
    recentMisconceptions: recentMisconceptions.map((m) => ({
      ...m,
      conceptName: getConceptById(m.concept)?.name || m.concept,
    })),
    prePostComparison,
  };
}

module.exports = {
  calculateWeightedMastery,
  getStudentOrThrow,
  listStudents,
  createStudent,
  refreshConceptMastery,
  recordLearningSessionActivity,
  recordExerciseSubmission,
  recordMisconception,
  getStudentProgress,
  getLearningAnalytics,
};
