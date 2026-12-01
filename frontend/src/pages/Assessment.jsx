import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ClipboardCheck,
  Play,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  TrendingUp,
  RotateCcw,
  Table2,
} from 'lucide-react';
import { api } from '../services/api';
import { useStudent } from '../context/useStudent';

const nowMs = () => Date.now();
import SqlEditor from '../components/playground/SqlEditor';
import ResultsTable from '../components/playground/ResultsTable';
import ErrorDisplay from '../components/playground/ErrorDisplay';
import SchemaViewer from '../components/playground/SchemaViewer';

export default function Assessment() {
  const { studentId } = useStudent();
  const [searchParams] = useSearchParams();

  const [refreshTick, setRefreshTick] = useState(0);
  const [overview, setOverview] = useState({
    loadedKey: null,
    history: [],
    comparison: null,
    schema: null,
    error: null,
  });

  // Active assessment session (scoped to studentId)
  const [sessionState, setSessionState] = useState({ studentId: null, data: null });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const questionStartRef = useRef(0);
  const [timeSpentByQ, setTimeSpentByQ] = useState({});
  const [showSchema, setShowSchema] = useState(false);

  // Test-run preview inside assessment
  const [previewResult, setPreviewResult] = useState(null);
  const [previewError, setPreviewError] = useState(null);
  const [runningPreview, setRunningPreview] = useState(false);

  // Completed submission result (scoped to studentId)
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [resultState, setResultState] = useState({ studentId: null, data: null });

  const requestKey = `${studentId}:${refreshTick}`;

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [hist, comp, sch] = await Promise.all([
          api.getAssessmentHistory(studentId),
          api.getPrePostComparison(studentId),
          api.getSchema(),
        ]);
        if (!active) return;
        setOverview({
          loadedKey: requestKey,
          history: hist.assessments || [],
          comparison: comp?.prePostComparison || null,
          schema: sch,
          error: null,
        });
      } catch (err) {
        if (!active) return;
        setOverview({
          loadedKey: requestKey,
          history: [],
          comparison: null,
          schema: null,
          error: err.message,
        });
      }
    })();
    return () => {
      active = false;
    };
  }, [studentId, requestKey]);

  const loading = overview.loadedKey !== requestKey;
  const { history, comparison, schema } = overview;
  const error = submitError || overview.error;
  const session = sessionState.studentId === studentId ? sessionState.data : null;
  const result = resultState.studentId === studentId ? resultState.data : null;

  const currentQuestion = session?.questions?.[currentIndex] || null;

  const handleStart = async (type, concept = null) => {
    setSubmitError(null);
    setResultState({ studentId, data: null });
    try {
      const data = await api.startAssessment(studentId, type, concept);
      const initialAnswers = {};
      for (const q of data.questions) {
        initialAnswers[q.id] = q.starterSql || '';
      }
      setSessionState({ studentId, data });
      setAnswers(initialAnswers);
      setTimeSpentByQ({});
      setCurrentIndex(0);
      questionStartRef.current = nowMs();
      setPreviewResult(null);
      setPreviewError(null);
    } catch (err) {
      setSubmitError(err.message);
    }
  };

  const handleGoToIndex = (nextIdx) => {
    if (!currentQuestion) return;
    const now = nowMs();
    const elapsedSec = questionStartRef.current
      ? Math.round((now - questionStartRef.current) / 1000)
      : 0;
    setTimeSpentByQ((prev) => ({
      ...prev,
      [currentQuestion.id]: (prev[currentQuestion.id] || 0) + elapsedSec,
    }));
    questionStartRef.current = now;
    setCurrentIndex(nextIdx);
    setPreviewResult(null);
    setPreviewError(null);
  };

  const handleTestRun = async () => {
    if (!currentQuestion || runningPreview) return;
    setRunningPreview(true);
    setPreviewError(null);
    try {
      const res = await api.executeSql(answers[currentQuestion.id] || '');
      setPreviewResult(res);
    } catch (err) {
      setPreviewResult(null);
      setPreviewError(err.message);
    } finally {
      setRunningPreview(false);
    }
  };

  const handleResetCurrentAnswer = () => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: currentQuestion.starterSql || '',
    }));
    setPreviewResult(null);
    setPreviewError(null);
  };

  const handleSubmitAssessment = async () => {
    if (!session || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const nowElapsed =
        currentQuestion && questionStartRef.current
          ? Math.round((nowMs() - questionStartRef.current) / 1000)
          : 0;
      const payload = session.questions.map((q) => ({
        questionId: q.id,
        studentQuery: answers[q.id] || '',
        timeSpent:
          (timeSpentByQ[q.id] || 0) + (q.id === currentQuestion?.id ? nowElapsed : 0),
      }));
      const res = await api.submitAssessment(session.assessmentId, payload);
      setResultState({ studentId, data: res });
      setSessionState({ studentId: null, data: null });
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !session && !result) {
    return (
      <div className="h-48 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />
    );
  }

  // Active Assessment Session View
  if (session && currentQuestion) {
    return (
      <div className="space-y-4 sm:space-y-5">
        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-indigo-400">
              {session.type === 'post' ? 'Post-Assessment' : 'Diagnostic Assessment'}
            </span>
            <h2 className="text-base font-semibold text-slate-100 mt-0.5">
              Question {currentIndex + 1} of {session.questions.length} · {currentQuestion.conceptName}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSchema((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-colors ${
                showSchema
                  ? 'border-blue-500/40 bg-blue-600/20 text-blue-300'
                  : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
              }`}
            >
              <Table2 className="w-3.5 h-3.5 text-blue-400" />
              <span>{showSchema ? 'Hide Schema' : 'View Schema'}</span>
            </button>
          </div>
        </div>

        {/* Question Step Pills */}
        <div className="flex flex-wrap gap-1.5">
          {session.questions.map((q, idx) => {
            const hasWritten = Boolean((answers[q.id] || '').trim());
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => handleGoToIndex(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  idx === currentIndex
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : hasWritten
                      ? 'bg-slate-900 text-slate-200 border-slate-700'
                      : 'bg-slate-950 text-slate-500 border-slate-800'
                }`}
              >
                {idx + 1}. {q.concept}
              </button>
            );
          })}
        </div>

        {error && <ErrorDisplay error={error} />}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {showSchema && (
            <div className="xl:col-span-4 xl:order-last">
              <SchemaViewer
                schema={schema}
                loading={false}
                onInsertText={(text) =>
                  setAnswers((prev) => {
                    const cur = prev[currentQuestion.id] || '';
                    return {
                      ...prev,
                      [currentQuestion.id]: `${cur}${cur.endsWith(' ') || cur.endsWith('\n') || !cur ? '' : ' '}${text}`,
                    };
                  })
                }
              />
            </div>
          )}

          <div className={`${showSchema ? 'xl:col-span-8' : 'xl:col-span-12'} space-y-4`}>
            <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  {currentQuestion.conceptName}
                </span>
                <span className="text-xs text-slate-400">
                  Difficulty {currentQuestion.difficulty}/3
                </span>
              </div>
              <h3 className="text-base font-semibold text-slate-100">{currentQuestion.title}</h3>
              <p className="text-sm text-slate-300">{currentQuestion.prompt}</p>
            </div>

            {/* Mobile quick-run bar above editor */}
            <div className="flex sm:hidden items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0b1120] p-2">
              <button
                type="button"
                onClick={handleTestRun}
                disabled={runningPreview}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100"
              >
                <Play className="w-3.5 h-3.5 text-blue-400" />
                <span>{runningPreview ? 'Running...' : 'Test Run'}</span>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => handleGoToIndex(currentIndex - 1)}
                  className="p-1.5 rounded-md border border-slate-800 bg-slate-900 disabled:opacity-40 text-slate-200"
                  aria-label="Previous question"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                {currentIndex < session.questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => handleGoToIndex(currentIndex + 1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-indigo-600 text-xs font-medium text-white"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitAssessment}
                    disabled={submitting}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-emerald-600 text-xs font-medium text-white"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Scoring...' : 'Submit'}</span>
                  </button>
                )}
              </div>
            </div>

            <SqlEditor
              value={answers[currentQuestion.id] || ''}
              onChange={(val) =>
                setAnswers((prev) => ({ ...prev, [currentQuestion.id]: val }))
              }
              onRun={handleTestRun}
              height="220px"
            />

            <div className="hidden sm:flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestRun}
                  disabled={runningPreview}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100"
                >
                  <Play className="w-3.5 h-3.5 text-blue-400" />
                  <span>{runningPreview ? 'Running...' : 'Test Run Query'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetCurrentAnswer}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Query</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => handleGoToIndex(currentIndex - 1)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-xs font-medium text-slate-200"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>

                {currentIndex < session.questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => handleGoToIndex(currentIndex + 1)}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitAssessment}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-medium text-white"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Scoring...' : 'Submit Assessment'}</span>
                  </button>
                )}
              </div>
            </div>

            {previewError && <ErrorDisplay error={previewError} />}
            {previewResult && <ResultsTable result={previewResult} />}
          </div>
        </div>
      </div>
    );
  }

  const preferredType = searchParams.get('type') === 'post' ? 'post' : searchParams.get('type') === 'concept' ? 'concept' : 'diagnostic';
  const paramConcept = searchParams.get('concept') || '';
  const hasDiagnostic = history.some((h) => h.type === 'diagnostic');

  return (
    <div className="space-y-6">
      {error && <ErrorDisplay error={error} />}

      {preferredType === 'concept' && paramConcept && (
        <div className="rounded-xl border border-blue-500/35 bg-blue-950/15 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-blue-300 uppercase tracking-wider">
              Focused Module Quiz
            </span>
            <h2 className="text-base sm:text-lg font-semibold text-slate-100">
              Concept Assessment: {paramConcept.toUpperCase()}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Test your mastery on this specific SQL module with up to 3 unseen curated SQL questions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleStart('concept', paramConcept)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm font-medium text-white shrink-0 transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>Start Module Quiz</span>
          </button>
        </div>
      )}

      {/* Assessment Launcher */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-indigo-500/30 bg-[#0b1120] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">
              Pre-Test / Retake
            </span>
            <ClipboardCheck className="w-5 h-5 text-indigo-400" />
          </div>
          <h2 className="text-lg font-semibold text-slate-100">Smart Diagnostic Assessment</h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            13 concept-mapped SQL questions covering core querying, joins, subqueries, CASE, window functions, CTEs, advanced SQL, and database fundamentals. Retakes automatically pick fresh questions.
          </p>
          <button
            type="button"
            onClick={() => handleStart('diagnostic')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs sm:text-sm font-medium text-white transition-colors"
          >
            {hasDiagnostic ? <RotateCcw className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
            <span>{hasDiagnostic ? 'Retake Diagnostic (Fresh Questions)' : 'Start Diagnostic Assessment'}</span>
          </button>
        </div>

        <div
          className={`rounded-xl border p-5 space-y-3 ${
            preferredType === 'post'
              ? 'border-purple-500/40 bg-[#0b1120]'
              : 'border-slate-800 bg-[#0b1120]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-purple-300 uppercase tracking-wider">
              Outcome Verification
            </span>
            <TrendingUp className="w-5 h-5 text-purple-400" />
          </div>
          <h2 className="text-lg font-semibold text-slate-100">Post-Assessment</h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Measure your learning gain after practicing weak concepts. Generates unseen higher-challenge questions and compares your score against your diagnostic baseline.
          </p>
          <button
            type="button"
            onClick={() => handleStart('post')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs sm:text-sm font-medium text-white transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>Start Post-Assessment</span>
          </button>
        </div>
      </div>

      {/* Just-Submitted Assessment Results */}
      {result && (
        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-medium text-indigo-300 uppercase">
                {result.type} results
              </span>
              <h3 className="text-xl font-semibold text-slate-100 mt-0.5">
                Score: {result.score} / {result.total} ({result.percentage}%)
              </h3>
            </div>
            {result.weakConcepts.length > 0 && (
              <Link
                to={`/playground?concept=${result.weakConcepts[0].concept}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white"
              >
                <span>Practice Weakest Concept ({result.weakConcepts[0].name})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {result.conceptBreakdown.map((cb) => (
              <div
                key={cb.concept}
                className={`rounded-lg border p-3 ${
                  cb.isWeak
                    ? 'border-rose-500/30 bg-rose-950/15'
                    : 'border-emerald-500/30 bg-emerald-950/15'
                }`}
              >
                <p className="text-xs font-medium text-slate-200">{cb.name}</p>
                <p
                  className={`text-lg font-semibold mt-1 ${
                    cb.isWeak ? 'text-rose-300' : 'text-emerald-300'
                  }`}
                >
                  {cb.correct}/{cb.total} ({cb.percentage}%)
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Updated mastery: {cb.updatedMastery}%
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-slate-200">Question Review</h4>
            {result.results.map((item) => (
              <div
                key={item.questionId}
                className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {item.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-100">
                      {item.title} ({item.concept})
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">{item.summary}</p>
                  </div>
                </div>
                {!item.isCorrect && (
                  <Link
                    to={`/playground?exercise=${item.questionId}`}
                    className="text-xs text-indigo-400 hover:text-indigo-300 shrink-0"
                  >
                    Practice →
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pre vs Post Comparison */}
      {comparison && comparison.postAssessment && (
        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Pre-Test vs. Post-Test Comparison
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Diagnostic #{comparison.preAssessment.id} ({comparison.preAssessment.percentage}%) → Latest Assessment #{comparison.postAssessment.id} ({comparison.postAssessment.percentage}%)
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                comparison.overallGain >= 0
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
              }`}
            >
              {comparison.overallGain >= 0 ? '+' : ''}
              {comparison.overallGain}% Overall Gain
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-4">Concept</th>
                  <th className="py-2 px-4">Pre-Test</th>
                  <th className="py-2 px-4">Post-Test</th>
                  <th className="py-2 pl-4">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {comparison.byConcept.map((row) => (
                  <tr key={row.concept}>
                    <td className="py-2.5 pr-4 font-medium text-slate-200">{row.name}</td>
                    <td className="py-2.5 px-4 text-slate-300">
                      {row.preScore !== null ? `${row.preScore}%` : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-300">
                      {row.postScore !== null ? `${row.postScore}%` : '—'}
                    </td>
                    <td className="py-2.5 pl-4 font-semibold">
                      {row.delta === null ? (
                        <span className="text-slate-500">—</span>
                      ) : (
                        <span className={row.delta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {row.delta >= 0 ? '+' : ''}
                          {row.delta}%
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Assessment History */}
      <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-100">Assessment History</h3>
        {history.length === 0 ? (
          <p className="text-xs text-slate-400">
            No completed assessments yet. Start your Smart Diagnostic Assessment above.
          </p>
        ) : (
          <div className="space-y-2">
            {history.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-800 bg-slate-900/50 px-4 py-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <span className="text-xs font-semibold uppercase text-indigo-300">
                    {item.type}
                  </span>
                  <span className="text-xs text-slate-400 ml-2">#{item.id}</span>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Completed: {item.completed_at}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-slate-100">
                    {item.score}/{item.total} ({item.percentage}%)
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
