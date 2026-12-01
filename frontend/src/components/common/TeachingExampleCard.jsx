import { BookOpen, Code2, Lightbulb, Database } from 'lucide-react';

export default function TeachingExampleCard({ example }) {
  if (!example) return null;

  const output = Array.isArray(example.expectedOutput)
    ? example.expectedOutput
    : [];

  return (
    <div className="rounded-xl border border-blue-500/20 bg-blue-950/20 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-blue-500/20 bg-blue-500/5">
        <BookOpen className="w-4 h-4 text-blue-400" />

        <div>
          <h3 className="text-sm font-semibold text-blue-200">
            Worked Example
          </h3>

          <p className="text-[11px] text-slate-400">
            Learn the concept with an independent example
          </p>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Example title */}
        <div>
          <h4 className="text-sm font-semibold text-slate-100">
            {example.title}
          </h4>

          {example.datasetName && (
            <div className="flex items-center gap-1.5 mt-1.5 text-xs text-slate-400">
              <Database className="w-3.5 h-3.5 text-blue-400" />
              <span>{example.datasetName}</span>
            </div>
          )}
        </div>

        {/* Problem */}
        {example.question && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-300">
              Example Problem
            </p>

            <p className="text-sm text-slate-300 leading-relaxed">
              {example.question}
            </p>
          </div>
        )}

        {/* SQL Query */}
        {example.query && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Code2 className="w-3.5 h-3.5 text-emerald-400" />

              <p className="text-xs font-semibold text-slate-300">
                SQL Solution
              </p>
            </div>

            <pre className="overflow-x-auto rounded-lg border border-slate-700 bg-[#080e1b] p-3 text-xs leading-relaxed text-emerald-300">
              <code>{example.query}</code>
            </pre>
          </div>
        )}

        {/* Explanation */}
        {example.explanation && (
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
            <div className="flex items-center gap-2 mb-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-amber-400" />

              <p className="text-xs font-semibold text-amber-300">
                Concept Explanation
              </p>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {example.explanation}
            </p>
          </div>
        )}

        {/* Illustrative output */}
        {output.length > 0 && (
          <div className="space-y-2">
            <div>
              <p className="text-xs font-semibold text-slate-300">
                Expected Output Preview
              </p>

              <p className="text-[10px] text-slate-500 mt-0.5">
                Illustrative sample output, not a live database result.
              </p>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-700">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-800/80">
                  <tr>
                    {Object.keys(output[0]).map((column) => (
                      <th
                        key={column}
                        className="px-3 py-2 font-semibold text-slate-300 whitespace-nowrap"
                      >
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {output.map((row, index) => (
                    <tr
                      key={index}
                      className="border-t border-slate-800 hover:bg-slate-800/30"
                    >
                      {Object.keys(output[0]).map((column) => (
                        <td
                          key={column}
                          className="px-3 py-2 text-slate-400 whitespace-nowrap"
                        >
                          {row[column] === null
                            ? 'NULL'
                            : String(row[column])}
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
    </div>
  );
}