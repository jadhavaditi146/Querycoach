/**
 * QueryCoach Backend Integration & Security Test Suite.
 * Run with: node --test backend/tests/integration.test.js
 */

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

const { initDatabases } = require('../src/database/init');
const { getAppDb, getExerciseDbReadOnly, closeAll } = require('../src/database/connection');
const { executeReadOnlyQuery, validateReadOnlySql, getExerciseSchemaMetadata } = require('../src/services/sqlExecutor');
const { getAllQuestions, getQuestionById, getQuestionsByConcept } = require('../src/data/questions');
const { concepts, getAllConceptIds } = require('../src/data/concepts');
const { evaluateQuery } = require('../src/services/queryEvaluator');
const { startAssessment, submitAssessment, getAssessmentHistory } = require('../src/services/assessmentEngine');
const { getStudentProgress, recordExerciseSubmission, getLearningAnalytics } = require('../src/services/performanceTracker');
const { detectWeaknesses } = require('../src/services/weaknessDetector');
const { getRecommendations } = require('../src/services/recommendationEngine');
const { analyzeDeterministically } = require('../src/services/fallbackAnalyzer');
const { seedDemoStudent } = require('../src/database/demoSeed');

// Fresh DB for each test run
before(() => {
  // Delete existing test DBs if any
  const fs = require('fs');
  const path = require('path');
  const dataDir = path.join(__dirname, '..', 'data');
  for (const f of ['querycoach.db', 'querycoach.db-wal', 'querycoach.db-shm', 'exercises.db', 'exercises.db-wal', 'exercises.db-shm']) {
    try { fs.unlinkSync(path.join(dataDir, f)); } catch {}
  }
  initDatabases();
});

after(() => {
  closeAll();
});

// ============================================================================
// 1. SQL EXECUTION SECURITY TESTS
// ============================================================================
describe('SQL Execution Security', () => {
  it('executes valid SELECT queries', () => {
    const result = executeReadOnlyQuery('SELECT COUNT(*) AS cnt FROM employees');
    assert.equal(result.rows[0].cnt, 35);
    assert.equal(result.rowCount, 1);
  });

  it('supports WHERE conditions', () => {
    const result = executeReadOnlyQuery("SELECT first_name FROM employees WHERE department_id = 1");
    assert.ok(result.rowCount >= 1);
    assert.ok(result.columns.includes('first_name'));
  });

  it('supports aggregate functions', () => {
    const result = executeReadOnlyQuery('SELECT AVG(salary) AS avg_sal FROM employees');
    assert.equal(result.rowCount, 1);
    assert.ok(typeof result.rows[0].avg_sal === 'number');
  });

  it('supports GROUP BY and HAVING', () => {
    const result = executeReadOnlyQuery(
      'SELECT department_id, COUNT(*) AS cnt FROM employees WHERE department_id IS NOT NULL GROUP BY department_id HAVING COUNT(*) >= 5'
    );
    assert.ok(result.rowCount >= 1);
    for (const row of result.rows) {
      assert.ok(row.cnt >= 5);
    }
  });

  it('supports INNER JOIN', () => {
    const result = executeReadOnlyQuery(
      'SELECT e.first_name, d.name AS dept FROM employees e INNER JOIN departments d ON e.department_id = d.id'
    );
    assert.equal(result.rowCount, 34); // 35 employees minus 1 without department
  });

  it('supports LEFT JOIN', () => {
    const result = executeReadOnlyQuery(
      'SELECT e.first_name, d.name AS dept FROM employees e LEFT JOIN departments d ON e.department_id = d.id'
    );
    assert.equal(result.rowCount, 35); // All employees including unassigned
  });

  it('rejects DROP TABLE', () => {
    assert.throws(() => executeReadOnlyQuery('DROP TABLE employees'), /not permitted|SELECT queries/i);
  });

  it('rejects DELETE', () => {
    assert.throws(() => executeReadOnlyQuery('DELETE FROM employees WHERE id = 1'), /not permitted|SELECT queries/i);
  });

  it('rejects INSERT', () => {
    assert.throws(() => executeReadOnlyQuery("INSERT INTO employees (first_name) VALUES ('Hacker')"), /not permitted|SELECT queries/i);
  });

  it('rejects UPDATE', () => {
    assert.throws(() => executeReadOnlyQuery("UPDATE employees SET salary = 999999 WHERE id = 1"), /not permitted|SELECT queries/i);
  });

  it('rejects ALTER TABLE', () => {
    assert.throws(() => executeReadOnlyQuery('ALTER TABLE employees ADD COLUMN hacked TEXT'), /not permitted|SELECT queries/i);
  });

  it('rejects ATTACH DATABASE', () => {
    assert.throws(() => executeReadOnlyQuery("ATTACH DATABASE ':memory:' AS hacked"), /not permitted|SELECT queries/i);
  });

  it('rejects PRAGMA', () => {
    assert.throws(() => executeReadOnlyQuery("PRAGMA table_info('employees')"), /not permitted|SELECT queries/i);
  });

  it('rejects multiple statements via semicolon', () => {
    assert.throws(() => executeReadOnlyQuery('SELECT 1; DROP TABLE employees'), /Multiple SQL statements/i);
  });

  it('rejects access to sqlite_master', () => {
    assert.throws(() => executeReadOnlyQuery('SELECT * FROM sqlite_master'), /not permitted/i);
  });

  it('rejects access to application database (querycoach)', () => {
    assert.throws(() => executeReadOnlyQuery('SELECT * FROM querycoach.students'), /not permitted/i);
  });

  it('rejects empty queries', () => {
    assert.throws(() => executeReadOnlyQuery(''), /Please enter/i);
  });

  it('rejects queries exceeding max length', () => {
    const longQuery = 'SELECT * FROM employees WHERE ' + 'salary > 0 AND '.repeat(500);
    assert.throws(() => executeReadOnlyQuery(longQuery), /exceeds maximum/i);
  });

  it('handles incorrect SQL with meaningful errors', () => {
    assert.throws(() => executeReadOnlyQuery('SELECT nonexistent_column FROM employees'), /no such column/i);
  });

  it('handles non-existent table references', () => {
    assert.throws(() => executeReadOnlyQuery('SELECT * FROM fake_table'), /no such table/i);
  });

  it('enforces row limit and returns truncated flag', () => {
    const result = executeReadOnlyQuery('SELECT * FROM employees', { maxRows: 5 });
    assert.equal(result.rowCount, 5);
    assert.equal(result.truncated, true);
  });

  it('schema metadata returns all 4 tables with correct row counts', () => {
    const schema = getExerciseSchemaMetadata();
    assert.equal(schema.tables.length, 4);
    const names = schema.tables.map((t) => t.name);
    assert.ok(names.includes('departments'));
    assert.ok(names.includes('employees'));
    assert.ok(names.includes('projects'));
    assert.ok(names.includes('employee_projects'));
    const empTable = schema.tables.find((t) => t.name === 'employees');
    assert.equal(empTable.rowCount, 35);
  });
});

// ============================================================================
// 2. QUESTION BANK VALIDATION
// ============================================================================
describe('Question Bank', () => {
  it('has questions for all 7 concepts', () => {
    const conceptIds = getAllConceptIds();
    for (const id of conceptIds) {
      const qs = getQuestionsByConcept(id);
      assert.ok(qs.length >= 2, `Concept ${id} should have at least 2 questions, found ${qs.length}`);
    }
  });

  it('every question expectedSql returns non-empty results', () => {
    const qs = getAllQuestions();
    for (const q of qs) {
      const result = executeReadOnlyQuery(q.expectedSql);
      assert.ok(result.rowCount > 0, `Question ${q.id} expectedSql returned 0 rows`);
    }
  });

  it('every question has 3 hints', () => {
    const qs = getAllQuestions();
    for (const q of qs) {
      assert.equal(q.hints.length, 3, `Question ${q.id} should have 3 hints`);
    }
  });

  it('every question has valid concept, difficulty, and prompt', () => {
    const qs = getAllQuestions();
    const validConcepts = new Set(getAllConceptIds());
    for (const q of qs) {
      assert.ok(validConcepts.has(q.concept), `${q.id} has invalid concept ${q.concept}`);
      assert.ok([1, 2, 3].includes(q.difficulty), `${q.id} has invalid difficulty`);
      assert.ok(q.prompt.length > 10, `${q.id} has short prompt`);
    }
  });
});

// ============================================================================
// 3. DETERMINISTIC QUERY EVALUATION
// ============================================================================
describe('Query Evaluation', () => {
  it('marks correct query as correct', () => {
    const q = getQuestionById('select-1');
    const result = evaluateQuery(q, 'SELECT * FROM departments');
    assert.equal(result.isCorrect, true);
  });

  it('marks wrong column selection as incorrect', () => {
    const q = getQuestionById('select-2');
    const result = evaluateQuery(q, 'SELECT first_name, last_name FROM employees');
    assert.equal(result.isCorrect, false);
    assert.ok(result.errorType === 'column_count_mismatch' || result.errorType === 'column_name_mismatch');
  });

  it('marks wrong row count as incorrect', () => {
    const q = getQuestionById('where-1');
    const result = evaluateQuery(q, 'SELECT first_name, last_name, salary FROM employees WHERE salary > 200000');
    assert.equal(result.isCorrect, false);
  });

  it('detects wrong ORDER BY direction', () => {
    const q = getQuestionById('orderby-1');
    // Run with ASC instead of DESC
    const result = evaluateQuery(q, 'SELECT first_name, last_name, salary FROM employees ORDER BY salary ASC');
    assert.equal(result.isCorrect, false);
    assert.equal(result.errorType, 'wrong_order');
  });

  it('marks correct ORDER BY query as correct', () => {
    const q = getQuestionById('orderby-1');
    const result = evaluateQuery(q, 'SELECT first_name, last_name, salary FROM employees ORDER BY salary DESC');
    assert.equal(result.isCorrect, true);
  });

  it('handles SQL execution errors gracefully', () => {
    const q = getQuestionById('select-1');
    const result = evaluateQuery(q, 'SELECT nonexistent FROM departments');
    assert.equal(result.isCorrect, false);
    assert.equal(result.errorType, 'execution_error');
  });

  it('handles dangerous SQL in submission', () => {
    const q = getQuestionById('select-1');
    const result = evaluateQuery(q, 'DROP TABLE departments');
    assert.equal(result.isCorrect, false);
    assert.equal(result.errorType, 'security_error');
  });

  it('accepts equivalent unordered queries regardless of internal row order', () => {
    const q = getQuestionById('groupby-1'); // requireOrder: false
    const result = evaluateQuery(q, 'SELECT status, COUNT(*) AS project_count FROM projects GROUP BY status');
    assert.equal(result.isCorrect, true);
  });
});

// ============================================================================
// 4. ASSESSMENT ENGINE
// ============================================================================
describe('Assessment Engine', () => {
  it('starts a diagnostic assessment with 7 questions (one per concept)', () => {
    const session = startAssessment(1, 'diagnostic');
    assert.equal(session.type, 'diagnostic');
    assert.equal(session.questions.length, 7);
    const coveredConcepts = new Set(session.questions.map((q) => q.concept));
    assert.equal(coveredConcepts.size, 7);
  });

  it('submits and scores an assessment deterministically', () => {
    const session = startAssessment(1, 'diagnostic');
    // Answer first question correctly, rest empty
    const firstQ = session.questions[0];
    const correctQuestion = getQuestionById(firstQ.id);
    const answers = session.questions.map((q) => ({
      questionId: q.id,
      studentQuery: q.id === firstQ.id ? correctQuestion.expectedSql : '',
      timeSpent: 10,
    }));

    const result = submitAssessment(session.assessmentId, answers);
    assert.equal(result.score, 1);
    assert.equal(result.total, 7);
    assert.ok(result.conceptBreakdown.length >= 1);
  });

  it('records assessment history', () => {
    const history = getAssessmentHistory(1);
    assert.ok(history.length >= 1);
    assert.ok(history[0].percentage !== undefined);
  });

  it('rejects double submission', () => {
    const session = startAssessment(1, 'practice');
    const answers = session.questions.map((q) => ({
      questionId: q.id,
      studentQuery: '',
      timeSpent: 0,
    }));
    submitAssessment(session.assessmentId, answers);
    assert.throws(() => submitAssessment(session.assessmentId, answers), /already been submitted/i);
  });

  it('retakes select different questions when available', () => {
    const s1 = startAssessment(1, 'diagnostic');
    const s1Ids = new Set(s1.questions.map((q) => q.id));
    submitAssessment(s1.assessmentId, s1.questions.map((q) => ({
      questionId: q.id, studentQuery: '', timeSpent: 0,
    })));

    const s2 = startAssessment(1, 'diagnostic');
    const s2Ids = new Set(s2.questions.map((q) => q.id));
    // At least some questions should differ (if the bank has enough per concept)
    let diffCount = 0;
    for (const id of s2Ids) {
      if (!s1Ids.has(id)) diffCount++;
    }
    // With 4 questions per concept and 7 concepts, retakes should have fresh questions
    assert.ok(diffCount >= 1, `Retake should pick at least 1 fresh question, found ${diffCount} different`);
  });
});

// ============================================================================
// 5. PERFORMANCE TRACKING & WEAKNESS DETECTION
// ============================================================================
describe('Performance Tracking', () => {
  it('records exercise submissions and updates concept mastery', () => {
    const result = recordExerciseSubmission({
      studentId: 1,
      exerciseId: 'select-1',
      studentQuery: 'SELECT * FROM departments',
      isCorrect: true,
      concept: 'select',
      difficulty: 1,
      feedback: 'Correct!',
    });
    assert.ok(result.submissionId > 0);
    assert.ok(result.mastery.masteryLevel > 0);
  });

  it('returns comprehensive progress with real DB records', () => {
    const progress = getStudentProgress(1);
    assert.ok(progress.student);
    assert.equal(progress.hasActivity, true);
    assert.ok(progress.conceptProgress.length === 7);
    assert.ok(progress.summary.totalSubmissions >= 1);
  });
});

describe('Weakness Detection', () => {
  it('detects weaknesses from incorrect submissions', () => {
    // Record several wrong submissions for a concept
    for (let i = 0; i < 3; i++) {
      recordExerciseSubmission({
        studentId: 1,
        exerciseId: 'leftjoin-1',
        studentQuery: 'SELECT * FROM employees',
        isCorrect: false,
        concept: 'leftjoin',
        difficulty: 1,
        feedback: 'Wrong',
      });
    }
    const analysis = detectWeaknesses(1);
    const leftJoin = analysis.allConcepts.find((c) => c.concept === 'leftjoin');
    assert.ok(leftJoin, 'leftjoin concept should exist');
    assert.ok(leftJoin.isWeak, 'leftjoin should be flagged as weak after 3 wrong submissions');
  });
});

describe('Recommendation Engine', () => {
  it('generates recommendations targeting weak concepts', () => {
    const recs = getRecommendations(1, 5);
    assert.ok(recs.recommendations.length >= 1);
    assert.ok(recs.nextAction);
    for (const rec of recs.recommendations) {
      assert.ok(rec.exerciseId);
      assert.ok(rec.concept);
      assert.ok(rec.reason);
    }
  });
});

// ============================================================================
// 6. DETERMINISTIC FALLBACK ANALYZER
// ============================================================================
describe('Deterministic Fallback Analyzer', () => {
  it('detects NULL equality comparison misconception', () => {
    const q = getQuestionById('where-3');
    const evaluation = evaluateQuery(q, 'SELECT first_name, last_name, department_id FROM employees WHERE department_id = NULL');
    const analysis = analyzeDeterministically({ question: q, studentQuery: 'SELECT first_name, last_name, department_id FROM employees WHERE department_id = NULL', evaluation });
    assert.equal(analysis.misconceptionType, 'null_equality_comparison');
    assert.ok(analysis.explanation.includes('IS NULL'));
    assert.equal(analysis.hints.length, 3);
  });

  it('detects wrong sort direction misconception', () => {
    const q = getQuestionById('orderby-1');
    const evaluation = evaluateQuery(q, 'SELECT first_name, last_name, salary FROM employees ORDER BY salary ASC');
    const analysis = analyzeDeterministically({ question: q, studentQuery: 'SELECT first_name, last_name, salary FROM employees ORDER BY salary ASC', evaluation });
    assert.equal(analysis.misconceptionType, 'incorrect_sort_direction');
  });

  it('provides recommended practice exercise', () => {
    const q = getQuestionById('select-3');
    const evaluation = evaluateQuery(q, 'SELECT job_title FROM employees');
    const analysis = analyzeDeterministically({ question: q, studentQuery: 'SELECT job_title FROM employees', evaluation });
    assert.ok(analysis.recommendedPractice);
    assert.ok(analysis.recommendedPractice.exerciseId);
  });
});

// ============================================================================
// 7. LEARNING ANALYTICS
// ============================================================================
describe('Learning Analytics', () => {
  it('returns real analytics data from DB records', () => {
    const analytics = getLearningAnalytics(1);
    assert.ok(analytics.hasActivity);
    assert.ok(analytics.conceptMastery.length === 7);
    assert.ok(analytics.accuracyTrend.length >= 1);
    // Pre/post comparison exists if diagnostic was completed
    assert.ok(analytics.prePostComparison !== undefined);
  });
});

// ============================================================================
// 8. EXPRESS API ROUTES (Programmatic)
// ============================================================================
describe('Express API Routes', () => {
  let app;
  let baseUrl;
  let server;

  before(async () => {
    const { createApp } = require('../server');
    app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', resolve);
    });
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(() => {
    if (server) server.close();
  });

  it('GET /api/health returns 200', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'ok');
  });

  it('GET /api/sql/schema returns tables', async () => {
    const res = await fetch(`${baseUrl}/api/sql/schema`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.tables.length, 4);
  });

  it('POST /api/sql/execute runs valid queries', async () => {
    const res = await fetch(`${baseUrl}/api/sql/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'SELECT COUNT(*) AS cnt FROM employees' }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.rows[0].cnt, 35);
  });

  it('POST /api/sql/execute rejects DROP', async () => {
    const res = await fetch(`${baseUrl}/api/sql/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'DROP TABLE employees' }),
    });
    assert.equal(res.status, 400);
  });

  it('GET /api/exercises returns exercise list', async () => {
    const res = await fetch(`${baseUrl}/api/exercises`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.exercises.length >= 20);
  });

  it('GET /api/progress returns student progress', async () => {
    const res = await fetch(`${baseUrl}/api/progress?studentId=1`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.conceptProgress.length === 7);
  });

  it('GET /api/recommendations returns adaptive recommendations', async () => {
    const res = await fetch(`${baseUrl}/api/recommendations?studentId=1`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.recommendations);
    assert.ok(data.nextAction);
  });

  it('GET /api/404 returns 404 for unknown route', async () => {
    const res = await fetch(`${baseUrl}/api/nonexistent`);
    assert.equal(res.status, 404);
  });
});

// ============================================================================
// 9. LEARNING SESSIONS & DEMO SEED
// ============================================================================
describe('Learning Sessions & Demo Seed', () => {
  it('populates learning_sessions when recording submissions', () => {
    const progress = getStudentProgress(1);
    assert.ok(progress.summary.sessionCount >= 1, 'Expected at least 1 recorded learning session');
  });

  it('seeds Demo Student idempotently without modifying Default Student', () => {
    const beforeDefault = getStudentProgress(1);
    const first = seedDemoStudent();
    assert.equal(first.created, true);
    assert.ok(first.diag.score < first.post.score, 'Demo student should show pre/post improvement');

    const second = seedDemoStudent();
    assert.equal(second.created, false);

    const demoAnalytics = getLearningAnalytics(first.student.id);
    assert.equal(demoAnalytics.hasActivity, true);
    assert.ok(demoAnalytics.prePostComparison.overallGain > 0);

    const afterDefault = getStudentProgress(1);
    assert.equal(afterDefault.summary.totalSubmissions, beforeDefault.summary.totalSubmissions);
  });
});
