import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import {
  ClipboardCheck,
  Target,
  Award,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Terminal,
  BookOpen,
  TrendingUp,
  Database,
  Sparkles,
  User,
} from 'lucide-react';
import { api } from '../services/api';
import { useStudent } from '../context/useStudent';

function statusColor(status) {
  if (status === 'mastered') return '#10b981';
  if (status === 'developing') return '#3b82f6';
  if (status === 'weak') return '#f43f5e';
  return '#475569';
}

export default function Dashboard() {
  const { studentId, activeStudent } = useStudent();
  const [state, setState] = useState({
    loadedStudentId: null,
    progress: null,
    recommendations: null,
    comparison: null,
    error: null,
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [prog, recs, comp] = await Promise.all([
          api.getProgress(studentId),
          api.getRecommendations(studentId, 4),
          api.getPrePostComparison(studentId),
        ]);
        if (!active) return;
        setState({
          loadedStudentId: studentId,
          progress: prog,
          recommendations: recs,
          comparison: comp?.prePostComparison || null,
          error: null,
        });
      } catch (err) {
        if (!active) return;
        setState({
          loadedStudentId: studentId,
          progress: null,
          recommendations: null,
          comparison: null,
          error: err.message,
        });
      }
    })();
    return () => {
      active = false;
    };
  }, [studentId]);

  const loading = state.loadedStudentId !== studentId;
  const { progress, recommendations, comparison, error } = state;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-28 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />
          <div className="h-28 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />
          <div className="h-28 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-5 text-sm text-rose-200">
        Failed to load dashboard data: {error}
      </div>
    );
  }

  // Meaningful Onboarding State for Brand-New Learners (Zero Fake Metrics)
  if (!progress?.hasActivity) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-indigo-500/30 bg-[#0b1120] p-6 sm:p-8 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-xs font-medium text-indigo-300">
            Welcome, {activeStudent?.name}
          </div>
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-100 tracking-tight">
              Start your personalized SQL learning path
            </h2>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
              QueryCoach diagnoses your exact SQL conceptual gaps first, then builds an adaptive practice plan with misconception coaching and measurable progress.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/assessment"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white transition-colors"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Take Diagnostic Assessment</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/playground"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sm font-medium text-slate-200 transition-colors"
            >
              <Terminal className="w-4 h-4 text-blue-400" />
              <span>Explore SQL Playground</span>
            </Link>
            <Link
              to="/lessons"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-sm font-medium text-slate-300 transition-colors"
            >
              <BookOpen className="w-4 h-4 text-purple-400" />
              <span>Browse Lessons</span>
            </Link>
          </div>
        </div>

        {/* Curriculum Roadmap Preview (real concepts from backend, zero fake scores) */}
        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">
              Core &amp; Advanced SQL Curriculum ({progress.conceptProgress.length} Modules)
            </h3>
            <span className="text-xs text-slate-400">No attempts recorded yet</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {progress.conceptProgress.map((c) => (
              <div
                key={c.concept}
                className="rounded-lg border border-slate-800/90 bg-slate-900/50 p-3.5 space-y-1.5"
              >
                <span className="text-[11px] font-mono text-slate-500">Module {c.order}</span>
                <h4 className="text-sm font-medium text-slate-200">{c.name}</h4>
                <span className="inline-block text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                  Not started
                </span>
              </div>
            ))}
          </div>
        </div>

        {progress.importedDatasets?.length > 0 && (
          <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Database className="w-4 h-4 text-blue-400" />
                <span>Your Imported Datasets ({progress.importedDatasets.length})</span>
              </div>
              <Link to="/playground" className="text-xs text-indigo-400 hover:text-indigo-300">
                Open in Playground →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {progress.importedDatasets.map((ds) => (
                <div
                  key={ds.id}
                  className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 space-y-1"
                >
                  <p className="text-xs font-medium text-slate-200 truncate">{ds.datasetName}</p>
                  <p className="text-[11px] font-mono text-slate-400">
                    {ds.tableName} · {ds.rowCount} rows
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const {
    summary,
    conceptProgress,
    weakConcepts,
    recentSubmissions,
    recentMisconceptions = [],
    importedDatasets = [],
  } = progress;
  const nextAction = recommendations?.nextAction;

  return (
    <div className="space-y-6">
      {/* Authenticated Learner Summary Bar */}
      <div className="rounded-xl border border-slate-800 bg-[#0b1120] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300 shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-slate-100 truncate">
              {activeStudent?.name}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {activeStudent?.isGuest ? 'Guest Learning Session' : activeStudent?.email}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
            Completed Modules:{' '}
            <strong className="text-emerald-300">
              {summary.modulesCompleted ?? summary.conceptsMastered}/{summary.totalConcepts}
            </strong>
          </span>
          <span className="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
            Imported Datasets:{' '}
            <strong className="text-blue-300">{summary.importedDatasetsCount ?? 0}</strong>
          </span>
        </div>
      </div>

      {/* Top KPI Cards — 100% Real DB Records */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Overall Proficiency</span>
            <Award className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-semibold text-slate-100">{summary.overallMastery}%</p>
          <p className="text-xs text-slate-500">
            {summary.modulesCompleted ?? summary.conceptsMastered} of {summary.totalConcepts} modules completed
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Exercises Solved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-semibold text-slate-100">{summary.solvedExercises}</p>
          <p className="text-xs text-slate-500">
            {summary.correctSubmissions}/{summary.totalSubmissions} submissions passed
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Weak Concepts</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-semibold text-slate-100">{weakConcepts.length}</p>
          <p className="text-xs text-slate-500">
            {summary.misconceptionCount} misconception(s) logged
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Assessments &amp; Datasets</span>
            <TrendingUp className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-semibold text-slate-100">
            {summary.assessmentsCompleted}
          </p>
          <p className="text-xs text-slate-500">
            {comparison?.overallGain !== null && comparison?.overallGain !== undefined
              ? `${comparison.overallGain >= 0 ? '+' : ''}${comparison.overallGain}% pre/post gain · `
              : `${summary.diagnosticCount} diagnostic · `}
            {summary.importedDatasetsCount ?? 0} CSV dataset(s)
          </p>
        </div>
      </div>

      {/* Adaptive Next Step Banner */}
      {nextAction && (
        <div className="rounded-xl border border-indigo-500/30 bg-[#0b1120] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
              <Target className="w-4 h-4" />
              <span>Recommended Next Step</span>
            </div>
            <h3 className="text-base font-semibold text-slate-100">{nextAction.title}</h3>
            <p className="text-xs sm:text-sm text-slate-400">{nextAction.description}</p>
          </div>
          <Link
            to={nextAction.route}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs sm:text-sm font-medium text-white shrink-0 transition-colors"
          >
            <span>Start Now</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Concept Mastery Chart + Personalized Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">Concept Mastery</h3>
            <Link to="/analytics" className="text-xs text-indigo-400 hover:text-indigo-300">
              Full Analytics →
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={conceptProgress}
                margin={{ top: 8, right: 12, left: -16, bottom: 42 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="concept"
                  interval={0}
                  angle={-32}
                  textAnchor="end"
                  height={56}
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  axisLine={{ stroke: '#334155' }}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={{ stroke: '#334155' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#e2e8f0',
                  }}
                  formatter={(val) => [`${val}%`, 'Mastery']}
                />
                <Bar dataKey="masteryLevel" radius={[4, 4, 0, 0]}>
                  {conceptProgress.map((entry) => (
                    <Cell key={entry.concept} fill={statusColor(entry.status)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-100">
            Targeted Practice Queue
          </h3>
          {recommendations?.recommendations?.length ? (
            <div className="space-y-2.5">
              {recommendations.recommendations.map((rec) => (
                <Link
                  key={rec.exerciseId}
                  to={`/playground?exercise=${rec.exerciseId}`}
                  className="block rounded-lg border border-slate-800 bg-slate-900/60 hover:border-indigo-500/40 hover:bg-slate-900 p-3 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-indigo-300">
                      {rec.conceptName}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      Level {rec.difficulty}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-100 mt-1">{rec.title}</p>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{rec.reason}</p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Complete an exercise or diagnostic to generate recommendations.
            </p>
          )}
        </div>
      </div>

      {/* Weak Concepts & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-100">Detected Weaknesses</h3>
          {weakConcepts.length === 0 ? (
            <p className="text-xs text-slate-400">
              No weak concepts currently flagged among attempted topics.
            </p>
          ) : (
            <div className="space-y-2.5">
              {weakConcepts.map((wc) => (
                <div
                  key={wc.concept}
                  className="rounded-lg border border-rose-500/20 bg-rose-950/10 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-100">{wc.name}</span>
                    <span className="text-xs font-semibold text-rose-300">
                      {wc.masteryLevel}% mastery
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{wc.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-100">Recent Submissions</h3>
          {recentSubmissions.length === 0 ? (
            <p className="text-xs text-slate-400">
              No SQL playground submissions yet.
            </p>
          ) : (
            <div className="space-y-2">
              {recentSubmissions.slice(0, 5).map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-lg border border-slate-800/80 bg-slate-900/40 px-3 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-200 truncate">
                      {sub.exercise_id} · {sub.conceptName}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                      {sub.student_query}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-medium px-2 py-0.5 rounded ${
                      sub.isCorrect
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    {sub.isCorrect ? 'Passed' : 'Needs Review'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* AI-Detected Misconceptions & Imported Datasets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-semibold text-slate-100">AI-Detected Misconceptions</h3>
            </div>
            <Link to="/analytics" className="text-xs text-indigo-400 hover:text-indigo-300">
              View All →
            </Link>
          </div>
          {recentMisconceptions.length === 0 ? (
            <p className="text-xs text-slate-400">
              No conceptual misconceptions recorded yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentMisconceptions.slice(0, 4).map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-purple-500/20 bg-purple-950/10 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-indigo-300">
                      {m.conceptName} · {m.exercise_id}
                    </span>
                    <code className="text-[11px] text-purple-300">{m.misconception_type}</code>
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-2">{m.explanation}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-blue-400" />
              <h3 className="text-sm font-semibold text-slate-100">Imported Datasets</h3>
            </div>
            <Link to="/playground" className="text-xs text-indigo-400 hover:text-indigo-300">
              Manage / Import →
            </Link>
          </div>
          {importedDatasets.length === 0 ? (
            <p className="text-xs text-slate-400">
              No custom CSV datasets imported yet. Upload a CSV in the SQL Playground to practice on your own tables.
            </p>
          ) : (
            <div className="space-y-2">
              {importedDatasets.slice(0, 5).map((ds) => (
                <div
                  key={ds.id}
                  className="rounded-lg border border-slate-800/80 bg-slate-900/40 px-3 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-200 truncate">{ds.datasetName}</p>
                    <p className="text-[11px] font-mono text-slate-400 truncate">
                      Table: {ds.tableName}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] px-2 py-0.5 rounded bg-blue-500/15 text-blue-300">
                    {ds.rowCount} rows
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
