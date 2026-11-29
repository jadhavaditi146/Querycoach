import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Sparkles,
  Lightbulb,
  ArrowRight,
  ChevronRight,
} from 'lucide-react';

export default function MistakeAnalyzerPanel({
  evaluation,
  analysis,
  onSelectExercise,
}) {
  const [revealedHints, setRevealedHints] = useState(0);

  if (!evaluation) return null;

  if (evaluation.isCorrect) {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-2">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <h4 className="text-sm font-semibold text-emerald-300">
              Correct Solution
            </h4>
            <p className="text-xs sm:text-sm text-emerald-100/90 mt-0.5">
              {evaluation.summary}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const hints = analysis?.hints || [];
  const nextHintIndex = Math.min(revealedHints, hints.length);

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0b1120] overflow-hidden">
      {/* Deterministic Evaluation Header */}
      <div className="p-4 border-b border-slate-800 bg-rose-950/15 flex items-start gap-3">
        <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-semibold text-rose-300">
              Not Quite Right
            </h4>
            {evaluation.errorType && (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
                {evaluation.errorType}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-200">{evaluation.summary}</p>
        </div>
      </div>

      {/* AI / Deterministic Misconception Analysis */}
      {analysis && (
        <div className="p-4 space-y-4">
          <div className="rounded-lg border border-purple-500/25 bg-purple-950/15 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-purple-300">
                <Sparkles className="w-4 h-4" />
                <span>Misconception Diagnosis</span>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                {analysis.source === 'gemini' ? 'Gemini AI Tutor' : 'Deterministic Tutor'}
              </span>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">
              {analysis.explanation}
            </p>

            {analysis.misconceptionType && (
              <div className="text-[11px] text-slate-400">
                Pattern detected:{' '}
                <code className="text-purple-300 bg-purple-500/10 px-1.5 py-0.5 rounded">
                  {analysis.misconceptionType}
                </code>
              </div>
            )}
          </div>

          {/* 3 Progressive Hints */}
          {hints.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <Lightbulb className="w-4 h-4" />
                  <span>Progressive Hints ({nextHintIndex}/{hints.length})</span>
                </div>
                {nextHintIndex < hints.length && (
                  <button
                    type="button"
                    onClick={() => setRevealedHints((c) => Math.min(c + 1, hints.length))}
                    className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition-colors"
                  >
                    <span>Reveal Hint {nextHintIndex + 1}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {nextHintIndex === 0 ? (
                <p className="text-xs text-slate-400">
                  Try adjusting your query first, or reveal progressive hints one step at a time.
                </p>
              ) : (
                <div className="space-y-2">
                  {hints.slice(0, nextHintIndex).map((hint, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-amber-500/20 bg-amber-950/10 px-3 py-2 text-xs sm:text-sm text-slate-200"
                    >
                      <span className="font-semibold text-amber-300 mr-1.5">
                        Hint {idx + 1}:
                      </span>
                      {hint}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Targeted Practice Recommendation */}
          {analysis.recommendedPractice && onSelectExercise && (
            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-400">
                Recommended warm-up: <strong className="text-slate-200">{analysis.recommendedPractice.title}</strong>
              </span>
              <button
                type="button"
                onClick={() => onSelectExercise(analysis.recommendedPractice.exerciseId)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300"
              >
                <span>Practice this</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
