/**
 * Personalized Adaptive Exercise Recommendation Engine.
 * Works purely algorithmically without requiring an LLM.
 */

const { getAppDb } = require('../database/connection');
const { getAllQuestions, getQuestionsByConcept } = require('../data/questions');
const { detectWeaknesses } = require('./weaknessDetector');

/**
 * Selects the optimal target difficulty (1, 2, or 3) based on concept mastery.
 */
function targetDifficultyForMastery(masteryLevel, totalAttempts) {
  if (totalAttempts === 0 || masteryLevel < 45) return 1;
  if (masteryLevel < 75) return 2;
  return 3;
}

/**
 * Generates personalized next-step recommendations for a student.
 */
function getRecommendations(studentId = 1, limit = 5) {
  const analysis = detectWeaknesses(studentId);
  const db = getAppDb();

  // Exercises the student already solved correctly
  const solvedRows = db.prepare(`
    SELECT exercise_id, MAX(created_at) AS last_solved
    FROM submissions
    WHERE student_id = ? AND is_correct = 1
    GROUP BY exercise_id
  `).all(studentId);
  const solvedSet = new Set(solvedRows.map((r) => r.exercise_id));

  // Exercises recently attempted (even if wrong)
  const recentAttempts = db.prepare(`
    SELECT exercise_id, is_correct, created_at
    FROM submissions
    WHERE student_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT 10
  `).all(studentId);
  const lastAttemptedId = recentAttempts[0]?.exercise_id || null;

  const conceptAnalysisMap = new Map(
    analysis.allConcepts.map((c) => [c.concept, c])
  );

  // Determine ordered target concepts:
  // 1. Weak concepts (if prerequisite is also weak, prioritize prerequisite first)
  // 2. Unstarted concepts in curriculum order
  // 3. Developing concepts for mastery reinforcement
  const orderedConcepts = [];
  const seen = new Set();

  for (const weak of analysis.weakConcepts) {
    // Check weak prerequisites first
    for (const prereqId of weak.prerequisites || []) {
      const prereq = conceptAnalysisMap.get(prereqId);
      if (prereq && prereq.isWeak && !seen.has(prereqId)) {
        orderedConcepts.push({ ...prereq, recommendationReason: `Strengthen prerequisite '${prereq.name}' before advancing in ${weak.name}.`, recommendRevision: true });
        seen.add(prereqId);
      }
    }
    if (!seen.has(weak.concept)) {
      orderedConcepts.push({ ...weak, recommendationReason: weak.reason, recommendRevision: weak.masteryLevel < 60 });
      seen.add(weak.concept);
    }
  }

  for (const unstarted of analysis.unstartedConcepts) {
    if (!seen.has(unstarted.concept)) {
      orderedConcepts.push({ ...unstarted, recommendationReason: `Start learning ${unstarted.name} to build your SQL foundation.`, recommendRevision: true });
      seen.add(unstarted.concept);
    }
  }

  for (const c of analysis.allConcepts) {
    if (!seen.has(c.concept)) {
      orderedConcepts.push({ ...c, recommendationReason: `Challenge yourself with harder ${c.name} problems.`, recommendRevision: false });
      seen.add(c.concept);
    }
  }

  const recommendations = [];
  const usedQuestionIds = new Set();

  for (const target of orderedConcepts) {
    if (recommendations.length >= limit) break;

    const pool = getQuestionsByConcept(target.concept);
    if (pool.length === 0) continue;

    const idealDiff = targetDifficultyForMastery(target.masteryLevel, target.totalAttempts);

    // Score each candidate question in this concept
    const scored = pool
      .filter((q) => !usedQuestionIds.has(q.id))
      .map((q) => {
        const alreadySolved = solvedSet.has(q.id);
        const diffDelta = Math.abs(q.difficulty - idealDiff);
        let score = 100 - diffDelta * 20;
        if (!alreadySolved) score += 35; // Prefer unsolved exercises
        if (q.id === lastAttemptedId && alreadySolved) score -= 40;
        return { question: q, score, alreadySolved };
      })
      .sort((a, b) => b.score - a.score);

    if (scored.length > 0) {
      const picked = scored[0];
      usedQuestionIds.add(picked.question.id);
      recommendations.push({
        exerciseId: picked.question.id,
        title: picked.question.title,
        concept: picked.question.concept,
        conceptName: target.name,
        difficulty: picked.question.difficulty,
        targetDifficulty: idealDiff,
        prompt: picked.question.prompt,
        alreadySolved: picked.alreadySolved,
        recommendRevision: target.recommendRevision,
        reason: target.recommendationReason,
        conceptMastery: target.masteryLevel,
      });
    }
  }

  // Next macro action guidance
  let nextAction;
  if (!analysis.hasCompletedDiagnostic) {
    nextAction = {
      type: 'take_diagnostic',
      title: 'Take Smart Diagnostic Assessment',
      description: 'Complete a concept-mapped diagnostic across all SQL modules so QueryCoach can detect your strengths and build your adaptive plan.',
      route: '/assessment',
    };
  } else if (analysis.weakConcepts.length > 0) {
    const topWeak = analysis.weakConcepts[0];
    nextAction = {
      type: 'practice_weak_concept',
      title: `Practice ${topWeak.name}`,
      description: topWeak.reason,
      concept: topWeak.concept,
      exerciseId: recommendations[0]?.exerciseId || null,
      route: recommendations[0] ? `/playground?exercise=${recommendations[0].exerciseId}` : '/playground',
    };
  } else {
    nextAction = {
      type: 'take_post_assessment',
      title: 'Verify Mastery with Post-Assessment',
      description: 'Your concept mastery looks strong! Take a fresh post-assessment to measure your learning improvement.',
      route: '/assessment?type=post',
    };
  }

  return {
    studentId,
    nextAction,
    weakConcepts: analysis.weakConcepts,
    recommendations,
    totalAvailableExercises: getAllQuestions().length,
  };
}

module.exports = {
  getRecommendations,
  targetDifficultyForMastery,
};
