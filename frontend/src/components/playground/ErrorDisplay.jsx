import { AlertCircle } from 'lucide-react';

export default function ErrorDisplay({ error }) {
  if (!error) return null;

  return (
    <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-4 flex items-start gap-3">
      <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
      <div className="min-w-0">
        <h4 className="text-sm font-semibold text-rose-300">SQL Error</h4>
        <p className="text-xs sm:text-sm font-mono text-rose-200/90 mt-1 break-words">
          {error}
        </p>
      </div>
    </div>
  );
}
