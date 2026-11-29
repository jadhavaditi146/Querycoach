/**
 * Algorithmic Concept-wise Weakness Detector.
 * Operates purely on database records without requiring an LLM.
 */

const { getAppDb } = require('../database/connection');
const { concepts } = require('../data/concepts');
const { getStudentProgress } = require('./performanceTracker');

const MASTERY_THRESHOLD = 75;

/**
 * Analyzes student performance & repeated misconceptions to rank concept weaknesses.
 */
function detectWeaknesses(studentId = 1) {
  const progress = getStudentProgress(studentId);
  const db = getAppDb();

  // Count repeated misconceptions per concept
  const misconceptionRows = db.prepare(`
    SELECT concept, misconception_type, COUNT(*) AS occurrences
    FROM misconceptions
    WHERE student_id = ?
    GROUP BY concept, misconception_type
    ORDER BY occurrences DESC
  `).all(studentId);

  const misconceptionsByConcept = new Map();
  for (const row of misconceptionRows) {
    if (!misconceptionsByConcept.has(row.concept)) {
      misconceptionsByConcept.set(row.concept, []);
    }
    misconceptionsByConcept.get(row.concept).push({
      type: row.misconception_type,
      occurrences: row.occurrences,
    });
  }

  // Recent 5 submission streak per concept
  const recentRows = db.prepare(`
    SELECT concept, is_correct, created_at
    FROM submissions
    WHERE student_id = ?
    ORDER BY created_at DESC, id DESC
  `).all(studentId);

  const recentByConcept = new Map();
  for (const r of recentRows) {
    if (!recentByConcept.has(r.concept)) {
      recentByConcept.set(r.concept, []);
    }
    const list = recentByConcept.get(r.concept);
    if (list.length < 5) {
      list.push(r.is_correct === 1);
    }
  }

  const conceptMetaMap = new Map(concepts.map((c) => [c.id, c]));

  const analyzedConcepts = progress.conceptProgress.map((cp) => {
    const meta = conceptMetaMap.get(cp.concept);
    const conceptMisconceptions = misconceptionsByConcept.get(cp.concept) || [];
    const totalMisconceptions = conceptMisconceptions.reduce((s, m) => s + m.occurrences, 0);
    const recentList = recentByConcept.get(cp.concept) || [];
    const recentFailures = recentList.filter((ok) => !ok).length;

    // Priority score (higher = needs urgent attention)
    let priorityScore = 0;
    if (cp.totalAttempts === 0) {
      priorityScore = 40; // Unexplored concept
    } else {
      priorityScore = (100 - cp.masteryLevel) + totalMisconceptions * 8 + recentFailures * 10;
    }

    const isWeak =
      cp.totalAttempts > 0 &&
      (cp.masteryLevel < MASTERY_THRESHOLD || recentFailures >= 2 || totalMisconceptions >= 2);

    let reason = 'Not started yet — take the diagnostic or try an introductory exercise.';
    if (cp.totalAttempts > 0) {
      if (cp.masteryLevel < 50) {
        reason = `Low mastery (${cp.masteryLevel}%) across ${cp.totalAttempts} attempt(s). Needs foundational revision.`;
      } else if (totalMisconceptions >= 2) {
        reason = `Repeated misconception (${conceptMisconceptions[0].type}) occurred ${totalMisconceptions} time(s).`;
      } else if (cp.masteryLevel < MASTERY_THRESHOLD) {
        reason = `Mastery is at ${cp.masteryLevel}%, below the ${MASTERY_THRESHOLD}% target.`;
      } else if (cp.status === 'mastered') {
        reason = `Strong mastery (${cp.masteryLevel}%) with ${cp.accuracy}% accuracy.`;
      } else {
        reason = `Progressing steadily (${cp.masteryLevel}%).`;
      }
    }

    return {
      concept: cp.concept,
      name: cp.name,
      order: cp.order,
      prerequisites: meta ? meta.prerequisites : [],
      masteryLevel: cp.masteryLevel,
      accuracy: cp.accuracy,
      totalAttempts: cp.totalAttempts,
      status: cp.status,
      isWeak,
      priorityScore,
      totalMisconceptions,
      topMisconceptions: conceptMisconceptions.slice(0, 3),
      reason,
    };
  });

  const weakConcepts = analyzedConcepts
    .filter((c) => c.isWeak)
    .sort((a, b) => b.priorityScore - a.priorityScore || a.order - b.order);

  const unstartedConcepts = analyzedConcepts
    .filter((c) => c.totalAttempts === 0)
    .sort((a, b) => a.order - b.order);

  return {
    studentId,
    hasActivity: progress.hasActivity,
    hasCompletedDiagnostic: progress.hasCompletedDiagnostic,
    weakConcepts,
    unstartedConcepts,
    allConcepts: analyzedConcepts,
  };
}

module.exports = {
  detectWeaknesses,
  MASTERY_THRESHOLD,
};
