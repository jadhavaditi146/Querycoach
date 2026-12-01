import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { BarChart3, ClipboardCheck, ArrowRight, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { useStudent } from '../context/useStudent';

export default function Analytics() {
  const { studentId } = useStudent();
  const [state, setState] = useState({
    loadedStudentId: null,
    analytics: null,
    error: null,
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api.getAnalytics(studentId);
        if (!active) return;
        setState({ loadedStudentId: studentId, analytics: data, error: null });
      } catch (err) {
        if (!active) return;
        setState({ loadedStudentId: studentId, analytics: null, error: err.message });
      }
    })();
    return () => {
      active = false;
    };
  }, [studentId]);

  const loading = state.loadedStudentId !== studentId;
  const { analytics, error } = state;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-64 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />
        <div className="h-64 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-5 text-sm text-rose-200">
        Failed to load analytics: {error}
      </div>
    );
  }

  if (!analytics?.hasActivity) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-8 text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-full bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
          <BarChart3 className="w-6 h-6" />
        </div>
        <div className="max-w-md mx-auto space-y-1.5">
          <h2 className="text-lg font-semibold text-slate-100">No Learning Data Yet</h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Analytics charts populate automatically from your real assessments, query submissions, and misconception history.
          </p>
        </div>
        <Link
          to="/assessment"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs sm:text-sm font-medium text-white"
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Start Diagnostic Assessment</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const {
    conceptMastery,
    accuracyTrend,
    misconceptionPatterns,
    recentMisconceptions,
    prePostComparison,
  } = analytics;

  return (
    <div className="space-y-6">
      {/* Concept Mastery + Cumulative Accuracy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-100">
            Concept Mastery & Accuracy (%)
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={conceptMastery} margin={{ top: 10, right: 10, left: -18, bottom: 42 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="concept"
                  interval={0}
                  angle={-32}
                  textAnchor="end"
                  height={56}
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                />
                <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="masteryLevel" name="Mastery %" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="accuracy" name="Raw Accuracy %" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-100">
            Cumulative Practice Accuracy Over Time
          </h3>
          {accuracyTrend.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-xs text-slate-400">
              Submit playground exercises to track your practice accuracy trend.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={accuracyTrend} margin={{ top: 10, right: 10, left: -18, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="attempt" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(v) => [`${v}%`, 'Cumulative Accuracy']}
                  />
                  <Line
                    type="monotone"
                    dataKey="cumulativeAccuracy"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#10b981' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Pre vs Post Assessment Chart */}
      {prePostComparison?.postAssessment && (
        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-100">
              Pre-Assessment vs. Post-Assessment by Concept
            </h3>
            <span className="text-xs font-semibold text-emerald-400">
              Overall Gain: {prePostComparison.overallGain >= 0 ? '+' : ''}
              {prePostComparison.overallGain}%
            </span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={prePostComparison.byConcept}
                margin={{ top: 10, right: 10, left: -18, bottom: 42 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="concept"
                  interval={0}
                  angle={-32}
                  textAnchor="end"
                  height={56}
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                />
                <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="preScore" name="Pre-Assessment %" fill="#64748b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="postScore" name="Post-Assessment %" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Repeated Misconceptions & Recent Mistake Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              Repeated Misconception Patterns
            </h3>
          </div>
          {misconceptionPatterns.length === 0 ? (
            <p className="text-xs text-slate-400">No misconceptions logged yet.</p>
          ) : (
            <div className="space-y-2">
              {misconceptionPatterns.map((m, idx) => (
                <div
                  key={`${m.type}-${m.concept}-${idx}`}
                  className="rounded-lg border border-slate-800 bg-slate-900/50 px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <code className="text-xs text-purple-300">{m.type}</code>
                    <p className="text-[11px] text-slate-400 mt-0.5">{m.conceptName}</p>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-rose-500/15 text-rose-300">
                    {m.count}x
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-100">
            Recent Misconception Feedback Log
          </h3>
          {recentMisconceptions.length === 0 ? (
            <p className="text-xs text-slate-400">No recent misconception logs.</p>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {recentMisconceptions.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-indigo-300">
                      {m.conceptName} · {m.exercise_id}
                    </span>
                    <code className="text-[11px] text-purple-300">{m.misconception_type}</code>
                  </div>
                  <p className="text-xs text-slate-300">{m.explanation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
