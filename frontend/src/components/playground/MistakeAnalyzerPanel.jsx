import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Sparkles,
  Lightbulb,
  ArrowRight,
  ChevronRight,
  BookOpenCheck,
} from 'lucide-react';
import TeachingExampleCard from '../common/TeachingExampleCard';

export default function MistakeAnalyzerPanel({
  evaluation,
  analysis,
  onSelectExercise,
}) {
  const [revealedHints, setRevealedHints] = useState(0);
  const [showExample, setShowExample] = useState(false);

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

  const hints =
    analysis?.hints?.length > 0
      ? analysis.hints
      : [analysis?.hint1, analysis?.hint2, analysis?.hint3].filter(Boolean);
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
            {analysis?.concept && (
              <span className="text-[11px] px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                {analysis.concept}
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
                <span>Conceptual Diagnosis</span>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                {analysis.source === 'gemini' ? 'Gemini AI Tutor' : 'Deterministic Tutor'}
              </span>
            </div>

            {analysis.misconception && (
              <p className="text-xs sm:text-sm font-semibold text-purple-100">
                {analysis.misconception}
              </p>
            )}

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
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

          {/* Independent Teaching Example */}
          {analysis.example && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setShowExample((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-300 hover:text-blue-200"
              >
                <BookOpenCheck className="w-3.5 h-3.5" />
                <span>
                  {showExample
                    ? 'Hide Independent Teaching Example'
                    : 'View Independent Teaching Example (Different Dataset)'}
                </span>
              </button>
              {showExample && <TeachingExampleCard example={analysis.example} />}
            </div>
          )}

          {/* Targeted Practice Recommendation */}
          {analysis.recommendedPractice && onSelectExercise && (
            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-400">
                Targeted next exercise:{' '}
                <strong className="text-slate-200">
                  {analysis.nextExercise || analysis.recommendedPractice.title}
                </strong>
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
