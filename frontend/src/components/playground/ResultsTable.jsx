import { Clock, Rows3 } from 'lucide-react';

export default function ResultsTable({ result }) {
  if (!result) return null;

  const { columns = [], rows = [], rowCount = 0, truncated = false, executionTimeMs } = result;

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0b1120] overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-900/50">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Rows3 className="w-3.5 h-3.5 text-blue-400" />
          <span className="font-medium">
            {rowCount} {rowCount === 1 ? 'row' : 'rows'} returned
          </span>
          {truncated && (
            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[11px]">
              Truncated at max limit
            </span>
          )}
        </div>
        {executionTimeMs !== undefined && (
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <Clock className="w-3.5 h-3.5" />
            <span>{executionTimeMs} ms</span>
          </div>
        )}
      </div>

      {columns.length === 0 ? (
        <div className="p-6 text-center text-sm text-slate-400">
          Query returned no columns.
        </div>
      ) : rows.length === 0 ? (
        <div className="p-6 text-center text-sm text-slate-400">
          Query executed cleanly, returning 0 rows.
        </div>
      ) : (
        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-900/90 sticky top-0 z-10">
              <tr>
                {columns.map((col, idx) => (
                  <th
                    key={`${col}-${idx}`}
                    className="px-3.5 py-2.5 font-mono font-semibold text-slate-300 border-b border-slate-800 whitespace-nowrap"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-800/30 transition-colors">
                  {columns.map((col, cIdx) => {
                    const val = row[col];
                    return (
                      <td
                        key={`${rIdx}-${cIdx}`}
                        className="px-3.5 py-2 font-mono text-slate-200 whitespace-nowrap"
                      >
                        {val === null || val === undefined ? (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] italic">
                            NULL
                          </span>
                        ) : (
                          String(val)
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
