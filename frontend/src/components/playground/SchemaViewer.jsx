import { useState } from 'react';
import { Table2, ChevronDown, ChevronRight, Key, Link2, Database } from 'lucide-react';

export default function SchemaViewer({ schema, loading, onInsertText }) {
  const [expanded, setExpanded] = useState({
    employees: true,
    departments: true,
    projects: false,
    employee_projects: false,
  });

  const toggle = (name) => {
    setExpanded((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0b1120] overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Database className="w-4 h-4 text-indigo-400 shrink-0" />
          <h3 className="text-sm font-semibold text-slate-100 truncate">
            {schema?.database || 'Sample Employee DB'}
          </h3>
        </div>
        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 shrink-0">
          Read-only
        </span>
      </div>

      {loading ? (
        <div className="p-4 text-xs text-slate-400">Loading schema...</div>
      ) : !schema?.tables?.length ? (
        <div className="p-4 text-xs text-slate-400">Schema unavailable.</div>
      ) : (
        <div className="divide-y divide-slate-800/70">
          {schema.tables.map((table) => {
            const isOpen =
              expanded[table.name] !== undefined
                ? Boolean(expanded[table.name])
                : schema.tables.length === 1;
            return (
              <div key={table.name}>
                <button
                  type="button"
                  onClick={() => toggle(table.name)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                    <Table2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span className="text-xs font-mono font-medium text-slate-200 truncate">
                      {table.name}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 shrink-0">
                    {table.rowCount} rows
                  </span>
                </button>

                {isOpen && (
                  <div className="bg-slate-950/50 px-3.5 py-2 space-y-1">
                    {table.columns.map((col) => (
                      <button
                        key={col.name}
                        type="button"
                        onClick={() => onInsertText && onInsertText(col.name)}
                        className="w-full flex items-center justify-between gap-2 py-1 px-1.5 rounded hover:bg-slate-800/50 text-left group transition-colors"
                        title={
                          col.foreignKey
                            ? `FK -> ${col.foreignKey.table}.${col.foreignKey.column} (click to insert)`
                            : 'Click to insert column name'
                        }
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          {col.primaryKey ? (
                            <Key className="w-3 h-3 text-amber-400 shrink-0" />
                          ) : col.foreignKey ? (
                            <Link2 className="w-3 h-3 text-purple-400 shrink-0" />
                          ) : (
                            <span className="w-3 shrink-0" />
                          )}
                          <span className="text-xs font-mono text-slate-300 group-hover:text-indigo-300 truncate">
                            {col.name}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono uppercase text-slate-500 shrink-0">
                          {col.type}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
