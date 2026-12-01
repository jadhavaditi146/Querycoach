/**
 * Optional demo learner seed script for QueryCoach.
 * Creates "Demo Student (Sarah Chen)" with authentic assessment history,
 * SQL submissions evaluated by the deterministic engine, misconception history,
 * learning sessions, and pre/post score progression.
 *
 * Leaves Default Student (id=1) untouched so new-learner onboarding remains verifiable.
 * Run with: npm run seed:demo
 */

const bcrypt = require('bcrypt');
const { initDatabases } = require('./init');
const { getAppDb, closeAll } = require('./connection');
const { concepts } = require('../data/concepts');
const { getQuestionById } = require('../data/questions');
const { evaluateQuery } = require('../services/queryEvaluator');
const { detectMisconceptionPattern } = require('../services/fallbackAnalyzer');
const { refreshConceptMastery } = require('../services/performanceTracker');

const DEMO_STUDENT_NAME = 'Demo Student (Sarah Chen)';
const DEMO_STUDENT_EMAIL = 'demo@querycoach.local';

function seedDemoStudent() {
  initDatabases();
  const db = getAppDb();

  let student = db
    .prepare('SELECT id, name, created_at FROM students WHERE name = ?')
    .get(DEMO_STUDENT_NAME);

  if (student) {
    const existingAssessments = db
      .prepare('SELECT COUNT(*) AS cnt FROM assessments WHERE student_id = ?')
      .get(student.id).cnt;
    const existingSubmissions = db
      .prepare('SELECT COUNT(*) AS cnt FROM submissions WHERE student_id = ?')
      .get(student.id).cnt;

    if (existingAssessments > 0 || existingSubmissions > 0) {
      console.log(`[DemoSeed] '${DEMO_STUDENT_NAME}' already seeded (id=${student.id}) — skipping.`);
      return { student, created: false };
    }
  } else {
    const maxUserId = db.prepare('SELECT COALESCE(MAX(id), 0) AS maxId FROM users').get().maxId;
    const maxStudentId = db.prepare('SELECT COALESCE(MAX(id), 0) AS maxId FROM students').get().maxId;
    const nextId = Math.max(maxUserId, maxStudentId) + 1;
    db.prepare("INSERT INTO students (id, name, created_at) VALUES (?, ?, datetime('now', '-3 days'))")
      .run(nextId, DEMO_STUDENT_NAME);
    const demoHash = bcrypt.hashSync('demo1234', 10);
    db.prepare(`
      INSERT OR IGNORE INTO users (id, name, email, password_hash, is_guest, created_at)
      VALUES (?, ?, ?, ?, 0, datetime('now', '-3 days'))
    `).run(nextId, DEMO_STUDENT_NAME, DEMO_STUDENT_EMAIL, demoHash);
    student = db
      .prepare('SELECT id, name, created_at FROM students WHERE id = ?')
      .get(nextId);
  }

  const studentId = student.id;

  const diagnosticItems = [
    {
      questionId: 'select-2',
      query: 'SELECT first_name, last_name, job_title FROM employees;',
      timeSpent: 32,
    },
    {
      questionId: 'where-3',
      query: 'SELECT first_name, last_name, department_id FROM employees WHERE department_id = NULL;',
      timeSpent: 48,
    },
    {
      questionId: 'orderby-3',
      query: 'SELECT first_name, last_name, salary FROM employees ORDER BY salary DESC LIMIT 5;',
      timeSpent: 35,
    },
    {
      questionId: 'aggregate-3',
      query: 'SELECT ROUND(AVG(salary), 2) AS avg_salary FROM employees WHERE department_id = 1;',
      timeSpent: 40,
    },
    {
      questionId: 'groupby-3',
      query: 'SELECT department_id, COUNT(*) AS employee_count FROM employees WHERE department_id IS NOT NULL AND COUNT(*) >= 6 GROUP BY department_id;',
      timeSpent: 62,
    },
    {
      questionId: 'innerjoin-2',
      query: "SELECT p.name, d.name FROM projects p INNER JOIN departments d ON p.department_id = d.id WHERE p.status = 'active';",
      timeSpent: 55,
    },
    {
      questionId: 'leftjoin-2',
      query: 'SELECT e.first_name, e.last_name FROM employees e INNER JOIN departments d ON e.department_id = d.id WHERE d.id IS NULL;',
      timeSpent: 70,
    },
  ];

  const practiceItems = [
    {
      questionId: 'where-3',
      query: 'SELECT first_name, last_name, department_id FROM employees WHERE department_id = NULL;',
      offset: '-2 days',
    },
    {
      questionId: 'where-1',
      query: 'SELECT first_name, last_name, salary FROM employees WHERE salary > 110000;',
      offset: '-44 hours',
    },
    {
      questionId: 'where-3',
      query: 'SELECT first_name, last_name, department_id FROM employees WHERE department_id IS NULL;',
      offset: '-42 hours',
    },
    {
      questionId: 'groupby-1',
      query: 'SELECT status, COUNT(*) AS project_count FROM projects;',
      offset: '-36 hours',
    },
    {
      questionId: 'groupby-1',
      query: 'SELECT status, COUNT(*) AS project_count FROM projects GROUP BY status;',
      offset: '-35 hours',
    },
    {
      questionId: 'groupby-3',
      query: 'SELECT department_id, COUNT(*) AS employee_count FROM employees WHERE department_id IS NOT NULL AND COUNT(*) >= 6 GROUP BY department_id;',
      offset: '-28 hours',
    },
    {
      questionId: 'groupby-3',
      query: 'SELECT department_id, COUNT(*) AS employee_count FROM employees WHERE department_id IS NOT NULL GROUP BY department_id HAVING COUNT(*) >= 6;',
      offset: '-27 hours',
    },
    {
      questionId: 'innerjoin-1',
      query: 'SELECT e.first_name, e.last_name, d.name AS department_name FROM employees e INNER JOIN departments d ON e.department_id = d.id;',
      offset: '-20 hours',
    },
    {
      questionId: 'innerjoin-2',
      query: "SELECT p.name AS project_name, d.name AS department_name FROM projects p INNER JOIN departments d ON p.department_id = d.id WHERE p.status = 'active';",
      offset: '-18 hours',
    },
    {
      questionId: 'leftjoin-3',
      query: 'SELECT e.first_name, e.last_name, COUNT(*) AS project_count FROM employees e LEFT JOIN employee_projects ep ON e.id = ep.employee_id GROUP BY e.id, e.first_name, e.last_name;',
      offset: '-10 hours',
    },
    {
      questionId: 'leftjoin-1',
      query: 'SELECT e.first_name, e.last_name, d.name AS department_name FROM employees e LEFT JOIN departments d ON e.department_id = d.id;',
      offset: '-8 hours',
    },
    {
      questionId: 'leftjoin-2',
      query: 'SELECT e.first_name, e.last_name FROM employees e LEFT JOIN departments d ON e.department_id = d.id WHERE d.id IS NULL;',
      offset: '-5 hours',
    },
  ];

  const postItems = [
    {
      questionId: 'select-4',
      query: 'SELECT DISTINCT location FROM departments;',
      timeSpent: 24,
    },
    {
      questionId: 'where-4',
      query: 'SELECT first_name, last_name, salary FROM employees WHERE department_id IN (1, 4) AND salary >= 100000;',
      timeSpent: 38,
    },
    {
      questionId: 'orderby-4',
      query: 'SELECT first_name, last_name, hire_date FROM employees ORDER BY hire_date DESC LIMIT 3;',
      timeSpent: 29,
    },
    {
      questionId: 'aggregate-4',
      query: 'SELECT MIN(salary) AS min_salary, MAX(salary) AS max_salary, COUNT(department_id) AS assigned_count FROM employees;',
      timeSpent: 41,
    },
    {
      questionId: 'groupby-4',
      query: 'SELECT project_id, SUM(hours_worked) AS total_hours FROM employee_projects GROUP BY project_id HAVING SUM(hours_worked) > 1000 ORDER BY total_hours DESC;',
      timeSpent: 49,
    },
    {
      questionId: 'innerjoin-4',
      query: 'SELECT p.name AS project_name, SUM(ep.hours_worked) AS total_hours FROM projects p INNER JOIN employee_projects ep ON p.id = ep.project_id GROUP BY p.id, p.name ORDER BY total_hours DESC;',
      timeSpent: 52,
    },
    {
      questionId: 'leftjoin-4',
      query: 'SELECT e.first_name, e.last_name FROM employees e INNER JOIN employee_projects ep ON e.id = ep.employee_id WHERE ep.project_id IS NULL;',
      timeSpent: 60,
    },
  ];

  const runSeedTx = db.transaction(() => {
    const insertAssessmentFromItems = (type, items, startedOffset, completedOffset) => {
      const assessInfo = db.prepare(`
        INSERT INTO assessments (student_id, type, score, total, started_at, completed_at)
        VALUES (?, ?, 0, ?, datetime('now', ?), datetime('now', ?))
      `).run(studentId, type, items.length, startedOffset, completedOffset);

      const assessmentId = assessInfo.lastInsertRowid;
      let score = 0;

      for (const item of items) {
        const q = getQuestionById(item.questionId);
        const evalResult = evaluateQuery(q, item.query);
        if (evalResult.isCorrect) {
          score += 1;
        } else {
          const pattern = detectMisconceptionPattern(q, item.query, evalResult);
          db.prepare(`
            INSERT INTO misconceptions (student_id, concept, exercise_id, student_query, misconception_type, explanation, created_at)
            VALUES (?, ?, ?, ?, ?, ?, datetime('now', ?))
          `).run(
            studentId,
            q.concept,
            q.id,
            item.query,
            pattern.misconceptionType,
            pattern.explanation,
            completedOffset
          );
        }

        db.prepare(`
          INSERT INTO assessment_answers (assessment_id, question_id, student_query, is_correct, concept, time_spent)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(assessmentId, q.id, item.query, evalResult.isCorrect ? 1 : 0, q.concept, item.timeSpent);
      }

      db.prepare('UPDATE assessments SET score = ? WHERE id = ?').run(score, assessmentId);
      return { assessmentId, score, total: items.length };
    };

    const diag = insertAssessmentFromItems('diagnostic', diagnosticItems, '-3 days', '-71 hours');

    const sessionCounts = new Map();
    for (const item of practiceItems) {
      const q = getQuestionById(item.questionId);
      const evalResult = evaluateQuery(q, item.query);

      db.prepare(`
        INSERT INTO submissions (student_id, exercise_id, student_query, is_correct, concept, difficulty, feedback, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', ?))
      `).run(
        studentId,
        q.id,
        item.query,
        evalResult.isCorrect ? 1 : 0,
        q.concept,
        q.difficulty,
        evalResult.summary,
        item.offset
      );

      if (!evalResult.isCorrect) {
        const pattern = detectMisconceptionPattern(q, item.query, evalResult);
        db.prepare(`
          INSERT INTO misconceptions (student_id, concept, exercise_id, student_query, misconception_type, explanation, created_at)
          VALUES (?, ?, ?, ?, ?, ?, datetime('now', ?))
        `).run(
          studentId,
          q.concept,
          q.id,
          item.query,
          pattern.misconceptionType,
          pattern.explanation,
          item.offset
        );
      } else {
        sessionCounts.set(q.concept, (sessionCounts.get(q.concept) || 0) + 1);
      }
    }

    for (const [concept, count] of sessionCounts.entries()) {
      db.prepare(`
        INSERT INTO learning_sessions (student_id, focus_concept, exercises_completed, started_at, ended_at)
        VALUES (?, ?, ?, datetime('now', '-1 day'), datetime('now', '-4 hours'))
      `).run(studentId, concept, count);
    }

    const post = insertAssessmentFromItems('post', postItems, '-1 hour', '-30 minutes');

    for (const c of concepts) {
      refreshConceptMastery(studentId, c.id);
    }

    return { diag, post };
  });

  const result = runSeedTx();
  console.log(
    `[DemoSeed] Created '${DEMO_STUDENT_NAME}' (id=${studentId}): ` +
      `Diagnostic ${result.diag.score}/${result.diag.total}, ` +
      `${practiceItems.length} practice submissions, ` +
      `Post-Assessment ${result.post.score}/${result.post.total}.`
  );

  return { student, created: true, ...result };
}

if (require.main === module) {
  try {
    seedDemoStudent();
  } finally {
    closeAll();
  }
}

module.exports = { seedDemoStudent, DEMO_STUDENT_NAME };
