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
  RefreshCw,
  AlertTriangle,
  X,
  BookOpenCheck,
} from 'lucide-react';
import { api } from '../services/api';
import { useStudent } from '../context/useStudent';
import SqlEditor from '../components/playground/SqlEditor';
import SchemaViewer from '../components/playground/SchemaViewer';
import ResultsTable from '../components/playground/ResultsTable';
import ErrorDisplay from '../components/playground/ErrorDisplay';
import MistakeAnalyzerPanel from '../components/playground/MistakeAnalyzerPanel';
import TeachingExampleCard from '../components/common/TeachingExampleCard';
import DatasetManagerPanel from '../components/playground/DatasetManagerPanel';
import DatasetImportModal from '../components/playground/DatasetImportModal';

const SANDBOX_STARTER_SQL = 'SELECT first_name, last_name, job_title\nFROM employees\nLIMIT 10;';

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
  const [baseSchema, setBaseSchema] = useState(null);
  const [datasets, setDatasets] = useState([]);
  const [activeDatasetId, setActiveDatasetId] = useState(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [loadingSchema, setLoadingSchema] = useState(true);
  const [showMobileSchema, setShowMobileSchema] = useState(false);

  const [concepts, setConcepts] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [selectedConcept, setSelectedConcept] = useState(paramConcept || 'all');
  const [mode, setMode] = useState(paramSql ? 'sandbox' : 'exercise');
  const [activeExerciseId, setActiveExerciseId] = useState(paramExercise);

  const [sql, setSql] = useState(SANDBOX_STARTER_SQL);
  const [editorResetKey, setEditorResetKey] = useState(0);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resettingWorkspace, setResettingWorkspace] = useState(false);
  const [showResetWorkspaceModal, setShowResetWorkspaceModal] = useState(false);
  const [workspaceNotice, setWorkspaceNotice] = useState(null);
  const [showConceptExample, setShowConceptExample] = useState(false);

  const [execResult, setExecResult] = useState(null);
  const [execError, setExecError] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [submissionKey, setSubmissionKey] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [schemaData, exData, dsData] = await Promise.all([
          api.getSchema(),
          api.getExercises({ studentId }),
          api.listDatasets().catch(() => ({ datasets: [] })),
        ]);
        if (!active) return;

        const fetchedExercises = exData.exercises || [];
        setBaseSchema(schemaData);
        setSchema(schemaData);
        setDatasets(dsData?.datasets || []);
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

  const activeDataset = datasets.find((d) => d.id === activeDatasetId) || null;
  const activeExercise = exercises.find((e) => e.id === activeExerciseId) || null;

  const filteredExercises = exercises.filter(
    (e) => selectedConcept === 'all' || e.concept === selectedConcept
  );

  const handleSelectDataset = async (dsOrNull) => {
    setExecResult(null);
    setExecError(null);
    setEvaluation(null);
    setAnalysis(null);
    setWorkspaceNotice(null);

    if (!dsOrNull) {
      setActiveDatasetId(null);
      setSchema(baseSchema);
      if (mode === 'sandbox') {
        setSql(SANDBOX_STARTER_SQL);
        setEditorResetKey((k) => k + 1);
      }
      return;
    }

    setMode('sandbox');
    setActiveDatasetId(dsOrNull.id);
    setSql(`SELECT *\nFROM ${dsOrNull.tableName}\nLIMIT 20;`);
    setEditorResetKey((k) => k + 1);
    try {
      const dsSchema = await api.getDatasetSchema(dsOrNull.id);
      setSchema(dsSchema);
    } catch (err) {
      setExecError(err.message);
    }
  };

  const handleDatasetImported = async (newDataset) => {
    setShowImportModal(false);
    setDatasets((prev) => [newDataset, ...prev]);
    await handleSelectDataset(newDataset);
    setWorkspaceNotice(
      `Imported '${newDataset.datasetName}' as table '${newDataset.tableName}' (${newDataset.rowCount} rows).`
    );
  };

  const handleDatasetsChanged = async (updatedDataset, deletedId) => {
    if (deletedId) {
      setDatasets((prev) => prev.filter((d) => d.id !== deletedId));
      return;
    }
    if (updatedDataset) {
      setDatasets((prev) => prev.map((d) => (d.id === updatedDataset.id ? updatedDataset : d)));
      if (activeDatasetId === updatedDataset.id) {
        const dsSchema = await api.getDatasetSchema(updatedDataset.id);
        setSchema(dsSchema);
        setSql(`SELECT *\nFROM ${updatedDataset.tableName}\nLIMIT 20;`);
        setEditorResetKey((k) => k + 1);
      }
    }
  };

  const selectExercise = (id) => {
    const found = exercises.find((e) => e.id === id);
    if (!found) return;
    setActiveDatasetId(null);
    setSchema(baseSchema);
    setMode('exercise');
    setActiveExerciseId(found.id);
    setSql(found.starterSql);
    setExecResult(null);
    setExecError(null);
    setEvaluation(null);
    setAnalysis(null);
    setWorkspaceNotice(null);
    setShowConceptExample(false);
    setEditorResetKey((k) => k + 1);
    setSearchParams({ exercise: found.id });
  };

  const handleRunQuery = async () => {
    if (running || submitting) return;
    setRunning(true);
    setExecError(null);
    setEvaluation(null);
    setAnalysis(null);
    setWorkspaceNotice(null);
    try {
      const res =
        mode === 'sandbox' && activeDatasetId
          ? await api.executeDatasetSql(activeDatasetId, sql)
          : await api.executeSql(sql);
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
    setWorkspaceNotice(null);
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

  const handleResetQuery = () => {
    let starter = paramSql || SANDBOX_STARTER_SQL;
    if (mode === 'exercise' && activeExercise) {
      starter = activeExercise.starterSql;
    } else if (mode === 'sandbox' && activeDataset) {
      starter = `SELECT *\nFROM ${activeDataset.tableName}\nLIMIT 20;`;
    }
    setSql(starter);
    setExecResult(null);
    setExecError(null);
    setEvaluation(null);
    setAnalysis(null);
    setEditorResetKey((k) => k + 1);
    setWorkspaceNotice('Starter query restored and editor output cleared. Saved progress was preserved.');
  };

  const handleConfirmResetWorkspace = async () => {
    if (resettingWorkspace) return;
    setResettingWorkspace(true);
    setExecError(null);
    try {
      const res = await api.resetWorkspace();
      if (res?.schema) {
        setBaseSchema(res.schema);
        setSchema(res.schema);
      }
      setActiveDatasetId(null);
      const starter =
        mode === 'exercise' && activeExercise
          ? activeExercise.starterSql
          : SANDBOX_STARTER_SQL;
      setSql(starter);
      setExecResult(null);
      setEvaluation(null);
      setAnalysis(null);
      setEditorResetKey((k) => k + 1);
      setShowResetWorkspaceModal(false);
      setWorkspaceNotice(
        res?.message || 'Workspace dataset restored. Assessments, accounts, and learning history preserved.'
      );
    } catch (err) {
      setExecError(err.message);
      setShowResetWorkspaceModal(false);
    } finally {
      setResettingWorkspace(false);
    }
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
            onClick={() => {
              setMode('exercise');
              if (activeDatasetId) {
                setActiveDatasetId(null);
                setSchema(baseSchema);
                if (activeExercise) {
                  setSql(activeExercise.starterSql);
                  setEditorResetKey((k) => k + 1);
                }
              }
            }}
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
                <div className="flex items-center gap-2">
                  {activeExercise.teachingExample && (
                    <button
                      type="button"
                      onClick={() => setShowConceptExample((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                        showConceptExample
                          ? 'bg-blue-600/20 text-blue-300 border-blue-500/40'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      <BookOpenCheck className="w-3.5 h-3.5 text-blue-400" />
                      <span>{showConceptExample ? 'Hide Example' : 'Example'}</span>
                    </button>
                  )}
                  {activeExercise.solved && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Solved
                    </span>
                  )}
                </div>
              </div>
              <h2 className="text-base font-semibold text-slate-100">
                {activeExercise.title}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {activeExercise.prompt}
              </p>
              {showConceptExample && activeExercise.teachingExample && (
                <div className="pt-2">
                  <TeachingExampleCard example={activeExercise.teachingExample} />
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  {activeDataset
                    ? `Free SQL Sandbox · ${activeDataset.datasetName}`
                    : 'Free SQL Sandbox'}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {activeDataset
                    ? `Querying your isolated table \`${activeDataset.tableName}\` (${activeDataset.rowCount} rows) in read-only mode.`
                    : 'Experiment freely with read-only SELECT queries against the sample employee database or import your own CSV dataset.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white shrink-0"
              >
                Import CSV Dataset
              </button>
            </div>
          )}

          {/* Compact Quick-Action Toolbar (Visible on mobile/tablet above editor) */}
          <div className="sm:hidden rounded-lg border border-slate-800 bg-[#0b1120] p-2 flex flex-wrap items-center justify-between gap-2">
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

              <button
                type="button"
                onClick={handleResetQuery}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                title="Reset Query"
                aria-label="Reset Query"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setShowResetWorkspaceModal(true)}
                className="p-1.5 rounded-md text-amber-400 hover:text-amber-300 hover:bg-amber-950/30"
                title="Reset Workspace"
                aria-label="Reset Workspace"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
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
            <div className="xl:hidden space-y-4">
              <DatasetManagerPanel
                datasets={datasets}
                activeDatasetId={activeDatasetId}
                onSelectDataset={handleSelectDataset}
                onOpenImportModal={() => setShowImportModal(true)}
                onDatasetsChanged={handleDatasetsChanged}
              />
              <SchemaViewer
                schema={schema}
                loading={loadingSchema}
                onInsertText={handleInsertText}
              />
            </div>
          )}

          {/* Monaco Editor */}
          <div className="space-y-2.5">
            <SqlEditor
              key={editorResetKey}
              value={sql}
              onChange={setSql}
              onRun={handleRunQuery}
              height="250px"
            />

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

                <button
                  type="button"
                  onClick={handleResetQuery}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-slate-300 hover:text-slate-100 bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-colors"
                  title="Restore starter query and clear output (preserves progress)"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Query</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowResetWorkspaceModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-amber-300 hover:text-amber-200 bg-amber-950/20 hover:bg-amber-950/40 border border-amber-500/30 transition-colors"
                  title="Restore original dataset and clear temporary results"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset Workspace</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowMobileSchema((s) => !s)}
                  className="hidden sm:inline-flex xl:hidden items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-slate-300 bg-slate-900 border border-slate-800 hover:bg-slate-800"
                >
                  <Table2 className="w-3.5 h-3.5 text-blue-400" />
                  <span>{showMobileSchema ? 'Hide Schema' : 'Schema'}</span>
                </button>
              </div>

              <span className="text-[11px] text-slate-500">
                Press <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300">Ctrl+Enter</kbd> to run
              </span>
            </div>
          </div>

          {workspaceNotice && (
            <div className="rounded-lg border border-blue-500/30 bg-blue-950/20 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-blue-200">
              <span>{workspaceNotice}</span>
              <button
                type="button"
                onClick={() => setWorkspaceNotice(null)}
                className="text-blue-300 hover:text-blue-100"
                aria-label="Dismiss notice"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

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

        {/* Right Sidebar (Desktop Split-Pane): Dataset Switcher + Schema Viewer + Quick Tips */}
        <div className="xl:col-span-4 space-y-4">
          <div className="hidden xl:block space-y-4">
            <DatasetManagerPanel
              datasets={datasets}
              activeDatasetId={activeDatasetId}
              onSelectDataset={handleSelectDataset}
              onOpenImportModal={() => setShowImportModal(true)}
              onDatasetsChanged={handleDatasetsChanged}
            />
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

      {/* Reset Workspace Confirmation Modal */}
      {showResetWorkspaceModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-workspace-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-[#0b1120] p-5 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 id="reset-workspace-title" className="text-base font-semibold text-slate-100">
                  Reset SQL Workspace?
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  This will restore the original Employee Sample Database state, clear temporary editor results and error messages, and reset your active query to the starter SQL.
                </p>
                <p className="text-xs text-emerald-300 pt-1">
                  Your account, completed assessments, exercise submissions, and learning history will remain preserved.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowResetWorkspaceModal(false)}
                disabled={resettingWorkspace}
                className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-slate-100 bg-slate-900 hover:bg-slate-800 border border-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmResetWorkspace}
                disabled={resettingWorkspace}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium text-white bg-amber-600 hover:bg-amber-500 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${resettingWorkspace ? 'animate-spin' : ''}`} />
                <span>{resettingWorkspace ? 'Restoring...' : 'Confirm Reset Workspace'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <DatasetImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImported={handleDatasetImported}
      />
    </div>
  );
}
