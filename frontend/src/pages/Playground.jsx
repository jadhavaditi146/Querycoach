import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Play,
  Send,
  RotateCcw,
  CheckCircle2,
  Code2,
  Filter,
  Sparkles,
  Table2,
} from 'lucide-react';
import { api } from '../services/api';
import { useStudent } from '../context/useStudent';
import SqlEditor from '../components/playground/SqlEditor';
import SchemaViewer from '../components/playground/SchemaViewer';
import ResultsTable from '../components/playground/ResultsTable';
import ErrorDisplay from '../components/playground/ErrorDisplay';
import MistakeAnalyzerPanel from '../components/playground/MistakeAnalyzerPanel';

const DIFFICULTY_LABELS = {
  1: { label: 'Beginner', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  2: { label: 'Intermediate', cls: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
  3: { label: 'Advanced', cls: 'bg-purple-500/15 text-purple-300 border-purple-500/30' },
};

export default function Playground() {
  const { studentId } = useStudent();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramExercise = searchParams.get('exercise') || '';
  const paramSql = searchParams.get('sql') || '';
  const paramConcept = searchParams.get('concept') || '';

  const [schema, setSchema] = useState(null);
  const [loadingSchema, setLoadingSchema] = useState(true);
  const [showMobileSchema, setShowMobileSchema] = useState(false);

  const [concepts, setConcepts] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [selectedConcept, setSelectedConcept] = useState(paramConcept || 'all');
  const [mode, setMode] = useState(paramSql ? 'sandbox' : 'exercise');
  const [activeExerciseId, setActiveExerciseId] = useState(paramExercise);

  const [sql, setSql] = useState('SELECT first_name, last_name, job_title\nFROM employees\nLIMIT 10;');
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [execResult, setExecResult] = useState(null);
  const [execError, setExecError] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [submissionKey, setSubmissionKey] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [schemaData, exData] = await Promise.all([
          api.getSchema(),
          api.getExercises({ studentId }),
        ]);
        if (!active) return;

        const fetchedExercises = exData.exercises || [];
        setSchema(schemaData);
        setConcepts(exData.concepts || []);
        setExercises(fetchedExercises);

        if (paramSql) {
          setMode('sandbox');
          setSql(paramSql);
        } else if (paramExercise && fetchedExercises.some((e) => e.id === paramExercise)) {
          const found = fetchedExercises.find((e) => e.id === paramExercise);
          setMode('exercise');
          setActiveExerciseId(found.id);
          setSql((prev) => (activeExerciseId === found.id && prev ? prev : found.starterSql));
        } else if (paramConcept) {
          setSelectedConcept(paramConcept);
          const firstForConcept = fetchedExercises.find((e) => e.concept === paramConcept);
          if (firstForConcept) {
            setMode('exercise');
            setActiveExerciseId(firstForConcept.id);
            setSql(firstForConcept.starterSql);
          }
        } else if (fetchedExercises.length > 0 && !activeExerciseId) {
          setActiveExerciseId(fetchedExercises[0].id);
          setSql(fetchedExercises[0].starterSql);
        }
      } catch (err) {
        if (active) setExecError(err.message);
      } finally {
        if (active) setLoadingSchema(false);
      }
    })();

    return () => {
      active = false;
    };
    // Intentionally sync with studentId and URL search parameters
  }, [studentId, paramExercise, paramSql, paramConcept]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeExercise = exercises.find((e) => e.id === activeExerciseId) || null;

  const filteredExercises = exercises.filter(
    (e) => selectedConcept === 'all' || e.concept === selectedConcept
  );

  const selectExercise = (id) => {
    const found = exercises.find((e) => e.id === id);
    if (!found) return;
    setMode('exercise');
    setActiveExerciseId(found.id);
    setSql(found.starterSql);
    setExecResult(null);
    setExecError(null);
    setEvaluation(null);
    setAnalysis(null);
    setSearchParams({ exercise: found.id });
  };

  const handleRunQuery = async () => {
    if (running || submitting) return;
    setRunning(true);
    setExecError(null);
    setEvaluation(null);
    setAnalysis(null);
    try {
      const res = await api.executeSql(sql);
      setExecResult(res);
    } catch (err) {
      setExecResult(null);
      setExecError(err.message);
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!activeExercise || running || submitting) return;
    setSubmitting(true);
    setExecError(null);
    setEvaluation(null);
    setAnalysis(null);
    try {
      const res = await api.submitExercise(activeExercise.id, {
        studentId,
        query: sql,
      });
      setEvaluation(res.evaluation);
      setAnalysis(res.analysis);
      setSubmissionKey((k) => k + 1);

      if (res.evaluation?.executionResult) {
        setExecResult(res.evaluation.executionResult);
      } else {
        setExecResult(null);
      }
      if (res.evaluation?.executionError) {
        setExecError(res.evaluation.executionError);
      }

      if (res.evaluation?.isCorrect) {
        setExercises((prev) =>
          prev.map((ex) => (ex.id === activeExercise.id ? { ...ex, solved: true } : ex))
        );
      }
    } catch (err) {
      setExecError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    if (!activeExercise) return;
    setSql(activeExercise.starterSql);
    setEvaluation(null);
    setAnalysis(null);
    setExecError(null);
  };

  const handleInsertText = (text) => {
    setSql((prev) => `${prev}${prev.endsWith(' ') || prev.endsWith('\n') ? '' : ' '}${text}`);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Mode & Exercise Selector Bar */}
      <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('exercise')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              mode === 'exercise'
                ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            Guided Exercises ({exercises.filter((e) => e.solved).length}/{exercises.length} solved)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('sandbox');
              setEvaluation(null);
              setAnalysis(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              mode === 'sandbox'
                ? 'bg-blue-600/20 text-blue-300 border-blue-500/40'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Free SQL Sandbox</span>
          </button>
        </div>

        {mode === 'exercise' && (
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                aria-label="Filter by concept"
                value={selectedConcept}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedConcept(val);
                  const first = exercises.find((ex) => val === 'all' || ex.concept === val);
                  if (first) selectExercise(first.id);
                }}
                className="w-full sm:w-auto bg-transparent text-xs text-slate-200 focus:outline-none"
              >
                <option value="all" className="bg-slate-900">All Concepts</option>
                {concepts.map((c) => (
                  <option key={c.id} value={c.id} className="bg-slate-900">
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <select
              aria-label="Select exercise"
              value={activeExerciseId}
              onChange={(e) => selectExercise(e.target.value)}
              className="w-full sm:w-auto sm:max-w-xs bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none"
            >
              {filteredExercises.map((ex) => (
                <option key={ex.id} value={ex.id} className="bg-slate-900">
                  {ex.solved ? '✓ ' : ''}
                  [{ex.concept.toUpperCase()} · L{ex.difficulty}] {ex.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left/Center Editor & Results */}
        <div className="xl:col-span-8 space-y-4">
          {mode === 'exercise' && activeExercise ? (
            <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                    {activeExercise.conceptName}
                  </span>
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded border ${
                      DIFFICULTY_LABELS[activeExercise.difficulty]?.cls || ''
                    }`}
                  >
                    {DIFFICULTY_LABELS[activeExercise.difficulty]?.label || `Level ${activeExercise.difficulty}`}
                  </span>
                </div>
                {activeExercise.solved && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Solved
                  </span>
                )}
              </div>
              <h2 className="text-base font-semibold text-slate-100">
                {activeExercise.title}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {activeExercise.prompt}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4">
              <h2 className="text-sm font-semibold text-slate-100">Free SQL Sandbox</h2>
              <p className="text-xs text-slate-400 mt-1">
                Experiment freely with read-only <code className="text-blue-300">SELECT</code> queries against the sample employee database.
              </p>
            </div>
          )}

          {/* Compact Quick-Action Toolbar (Visible on mobile/tablet above editor) */}
          <div className="xl:hidden rounded-lg border border-slate-800 bg-[#0b1120] p-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleRunQuery}
                disabled={running || submitting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-medium text-slate-100 border border-slate-700"
              >
                <Play className="w-3.5 h-3.5 text-blue-400" />
                <span>{running ? 'Running...' : 'Run'}</span>
              </button>

              {mode === 'exercise' && activeExercise && (
                <button
                  type="button"
                  onClick={handleSubmitAnswer}
                  disabled={running || submitting}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-medium text-white"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Checking...' : 'Submit'}</span>
                </button>
              )}

              {mode === 'exercise' && activeExercise && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                  title="Reset query"
                  aria-label="Reset query"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowMobileSchema((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                showMobileSchema
                  ? 'bg-blue-600/20 text-blue-300 border-blue-500/40'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              <Table2 className="w-3.5 h-3.5 text-blue-400" />
              <span>{showMobileSchema ? 'Hide Schema' : 'Schema'}</span>
            </button>
          </div>

          {showMobileSchema && (
            <div className="xl:hidden">
              <SchemaViewer
                schema={schema}
                loading={loadingSchema}
                onInsertText={handleInsertText}
              />
            </div>
          )}

          {/* Monaco Editor */}
          <div className="space-y-2.5">
            <SqlEditor value={sql} onChange={setSql} onRun={handleRunQuery} height="250px" />

            <div className="hidden sm:flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleRunQuery}
                  disabled={running || submitting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs sm:text-sm font-medium text-slate-100 border border-slate-700 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 text-blue-400" />
                  <span>{running ? 'Running...' : 'Run Query'}</span>
                </button>

                {mode === 'exercise' && activeExercise && (
                  <button
                    type="button"
                    onClick={handleSubmitAnswer}
                    disabled={running || submitting}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs sm:text-sm font-medium text-white transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Evaluating...' : 'Submit Answer'}</span>
                  </button>
                )}

                {mode === 'exercise' && activeExercise && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              <span className="text-[11px] text-slate-500">
                Press <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300">Ctrl+Enter</kbd> to run
              </span>
            </div>
          </div>

          {/* Evaluation & AI Mistake Analyzer */}
          {evaluation && (
            <MistakeAnalyzerPanel
              key={submissionKey}
              evaluation={evaluation}
              analysis={analysis}
              onSelectExercise={selectExercise}
            />
          )}

          {/* Error & Query Results */}
          {execError && <ErrorDisplay error={execError} />}
          {execResult && <ResultsTable result={execResult} />}
        </div>

        {/* Right Sidebar (Desktop Split-Pane): Schema Viewer + Quick Tips */}
        <div className="xl:col-span-4 space-y-4">
          <div className="hidden xl:block">
            <SchemaViewer
              schema={schema}
              loading={loadingSchema}
              onInsertText={handleInsertText}
            />
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>How QueryCoach Evaluates</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Your SQL runs against a read-only SQLite employee database. Correctness is checked deterministically against expected output rows and columns—never guessed by an AI.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
