import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { useStudent } from '../context/useStudent';
import TeachingExampleCard from '../components/common/TeachingExampleCard';

const STATUS_BADGES = {
  mastered: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  developing: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  weak: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  not_started: 'bg-slate-800 text-slate-400 border-slate-700',
};

export default function Lessons() {
  const { studentId } = useStudent();
  const [state, setState] = useState({
    loadedStudentId: null,
    lessons: [],
    error: null,
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api.getLessons(studentId);
        if (!active) return;
        setState({
          loadedStudentId: studentId,
          lessons: data.lessons || [],
          error: null,
        });
      } catch (err) {
        if (!active) return;
        setState({
          loadedStudentId: studentId,
          lessons: [],
          error: err.message,
        });
      }
    })();
    return () => {
      active = false;
    };
  }, [studentId]);

  const loading = state.loadedStudentId !== studentId;
  const { lessons, error } = state;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-36 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />
        <div className="h-36 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-5 text-sm text-rose-200">
        Failed to load lessons: {error}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
          <BookOpen className="w-4 h-4" />
          <span>SQL Concept Modules</span>
        </div>
        <h2 className="text-lg font-semibold text-slate-100 mt-1">
          Structured Concept Guides &amp; Independent Examples ({lessons.length} Modules)
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Each module tracks your real mastery level and exercise completion, teaches concepts with independent examples, and connects to curated SQL practice and module quizzes.
        </p>
      </div>

      <div className="space-y-4">
        {lessons.map((lesson) => (
          <div
            key={lesson.id}
            className="rounded-xl border border-slate-800 bg-[#0b1120] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono text-slate-500">Module {lesson.order}</span>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded border capitalize ${
                      STATUS_BADGES[lesson.status] || STATUS_BADGES.not_started
                    }`}
                  >
                    {lesson.status.replace('_', ' ')}
                    {lesson.totalAttempts > 0 ? ` · ${lesson.masteryLevel}%` : ''}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300">
                    {lesson.solvedCount || 0}/{lesson.totalExercises || lesson.exercises?.length || 0} solved
                  </span>
                  {lesson.isCompleted && (
                    <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      <CheckCircle2 className="w-3 h-3" />
                      Completed
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-slate-100 mt-1">
                  {lesson.name}
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">{lesson.summary || lesson.description}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  to={`/assessment?type=concept&concept=${lesson.id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition-colors"
                >
                  <span>Module Quiz</span>
                </Link>
                <Link
                  to={`/playground?concept=${lesson.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white transition-colors"
                >
                  <span>Practice {lesson.exercises?.length || 0} Exercises</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Key Syntax & Live Example */}
              <div className="space-y-3">
                {lesson.keySyntax && (
                  <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                    <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                      Core Pattern
                    </span>
                    <pre className="text-xs font-mono text-blue-300 mt-1.5 overflow-x-auto">
                      {lesson.keySyntax}
                    </pre>
                  </div>
                )}

                {lesson.teachingExample ? (
                  <TeachingExampleCard example={lesson.teachingExample} />
                ) : (
                  lesson.exampleSql && (
                    <TeachingExampleCard
                      example={{
                        title: lesson.exampleTitle,
                        datasetName: lesson.exampleDataset,
                        question: lesson.exampleQuestion,
                        query: lesson.exampleSql,
                        explanation: lesson.exampleExplanation,
                        expectedOutput: lesson.exampleExpectedOutput,
                      }}
                    />
                  )
                )}
              </div>

              {/* Skills & Common Pitfalls */}
              <div className="space-y-3">
                <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-3 space-y-2">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Skills Covered
                  </span>
                  <ul className="space-y-1">
                    {lesson.skills?.map((skill) => (
                      <li key={skill} className="flex items-start gap-2 text-xs text-slate-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{skill}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {lesson.commonPitfalls?.length > 0 && (
                  <div className="rounded-lg border border-amber-500/20 bg-amber-950/10 p-3 space-y-1.5">
                    <span className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
                      Common Mistakes to Avoid
                    </span>
                    <ul className="space-y-1">
                      {lesson.commonPitfalls.map((pitfall) => (
                        <li key={pitfall} className="flex items-start gap-2 text-xs text-slate-300">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                          <span>{pitfall}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
