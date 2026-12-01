import { BookOpenCheck } from 'lucide-react';

export default function TeachingExampleCard({ example, compact = false }) {
  if (!example) return null;

  const outputRows = Array.isArray(example.expectedOutput) ? example.expectedOutput : [];
  const outputCols = outputRows.length > 0 ? Object.keys(outputRows[0]) : [];

  return (
    <div className="rounded-lg border border-blue-500/25 bg-blue-950/15 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-300">
          <BookOpenCheck className="w-4 h-4 shrink-0" />
          <span>Independent Teaching Example{example.title ? `: ${example.title}` : ''}</span>
        </div>
        {example.datasetName && (
          <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
            Domain: {example.datasetName}
          </span>
        )}
      </div>

      {example.question && (
        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
          <span className="font-semibold text-slate-300">Problem: </span>
          {example.question}
        </p>
      )}

      {example.query && (
        <div className="rounded-md border border-slate-800 bg-slate-950/80 p-2.5">
          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
            Example SQL
          </span>
          <pre className="text-xs font-mono text-blue-200 overflow-x-auto whitespace-pre-wrap">
            {example.query}
          </pre>
        </div>
      )}

      {example.explanation && (
        <p className="text-xs text-slate-300 leading-relaxed">
          <span className="font-semibold text-slate-200">Why this works: </span>
          {example.explanation}
        </p>
      )}

      {!compact && outputCols.length > 0 && (
        <div className="space-y-1">
          <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
            Expected Output Preview
          </span>
          <div className="overflow-x-auto rounded-md border border-slate-800 bg-slate-950/60">
            <table className="w-full text-left text-[11px] font-mono">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/70 text-slate-300">
                  {outputCols.map((col) => (
                    <th key={col} className="px-2.5 py-1.5 font-semibold">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {outputRows.map((row, idx) => (
                  <tr key={idx}>
                    {outputCols.map((col) => (
                      <td key={col} className="px-2.5 py-1">
                        {row[col] === null || row[col] === undefined ? (
                          <span className="text-slate-500 italic">NULL</span>
                        ) : (
                          String(row[col])
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
