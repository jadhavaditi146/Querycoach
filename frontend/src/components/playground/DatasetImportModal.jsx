import { useState } from 'react';
import { Upload, X, FileSpreadsheet, AlertCircle, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api';

const MAX_CLIENT_BYTES = 2 * 1024 * 1024;

export default function DatasetImportModal({ isOpen, onClose, onImported }) {
  const [fileName, setFileName] = useState('');
  const [csvContent, setCsvContent] = useState('');
  const [preview, setPreview] = useState(null);
  const [datasetName, setDatasetName] = useState('');
  const [tableName, setTableName] = useState('');
  const [previewing, setPreviewing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const resetForm = () => {
    setFileName('');
    setCsvContent('');
    setPreview(null);
    setDatasetName('');
    setTableName('');
    setError(null);
  };

  const handleClose = () => {
    if (importing || previewing) return;
    resetForm();
    onClose();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setPreview(null);

    if (file.size > MAX_CLIENT_BYTES) {
      setError('CSV file exceeds the 2 MB size limit.');
      return;
    }

    setPreviewing(true);
    try {
      const text = await file.text();
      setFileName(file.name);
      setCsvContent(text);
      const data = await api.previewCsv({ csvContent: text, fileName: file.name });
      setPreview(data);
      setDatasetName(data.suggestedDatasetName || '');
      setTableName(data.suggestedTableName || '');
    } catch (err) {
      setError(err.message || 'Failed to parse CSV file.');
      setCsvContent('');
    } finally {
      setPreviewing(false);
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    if (!preview || !csvContent || importing) return;
    setError(null);
    setImporting(true);
    try {
      const res = await api.importCsv({
        csvContent,
        tableName: tableName.trim(),
        datasetName: datasetName.trim() || tableName.trim(),
      });
      resetForm();
      onImported(res.dataset);
    } catch (err) {
      setError(err.message || 'Failed to import dataset.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-dataset-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-[#0b1120] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-indigo-400" />
            <h3 id="import-dataset-title" className="text-base font-semibold text-slate-100">
              Import CSV Dataset
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
            aria-label="Close import modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleImport} className="p-5 space-y-4 overflow-y-auto">
          <div className="rounded-lg border border-dashed border-slate-700 bg-slate-900/50 p-4 text-center space-y-2">
            <Upload className="w-6 h-6 text-indigo-400 mx-auto" />
            <div className="text-xs text-slate-300">
              Select a UTF-8 CSV file (max 2 MB, up to 5,000 rows, 50 columns).
            </div>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-medium text-slate-100 cursor-pointer">
              <span>{previewing ? 'Validating CSV...' : fileName || 'Choose CSV File'}</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
                disabled={previewing || importing}
              />
            </label>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-3.5 py-2.5 flex items-start gap-2 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {preview && (
            <>
              <div className="rounded-lg border border-emerald-500/25 bg-emerald-950/15 px-3.5 py-2.5 flex items-center gap-2 text-xs text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Detected <strong>{preview.columns.length}</strong> columns and{' '}
                  <strong>{preview.rowCount}</strong> valid rows.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="ds-name" className="block text-xs font-medium text-slate-300">
                    Dataset Label
                  </label>
                  <input
                    id="ds-name"
                    type="text"
                    required
                    value={datasetName}
                    onChange={(e) => setDatasetName(e.target.value)}
                    placeholder="My Sales Data"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="ds-table" className="block text-xs font-medium text-slate-300">
                    SQL Table Name (lowercase &amp; underscores)
                  </label>
                  <input
                    id="ds-table"
                    type="text"
                    required
                    pattern="^[a-z][a-z0-9_]{0,47}$"
                    value={tableName}
                    onChange={(e) => setTableName(e.target.value.toLowerCase())}
                    placeholder="my_sales_data"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-300">
                  Detected Columns &amp; Types
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {preview.columns.map((col) => (
                    <span
                      key={col.name}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-200"
                    >
                      <span>{col.name}</span>
                      <span className="text-indigo-400">{col.type}</span>
                    </span>
                  ))}
                </div>
              </div>

              {preview.previewRows?.length > 0 && (
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-slate-300">
                    Preview (First {preview.previewRows.length} rows)
                  </span>
                  <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950/70 max-h-48">
                    <table className="w-full text-left text-[11px] font-mono">
                      <thead>
                        <tr className="border-b border-slate-800 bg-slate-900 text-slate-300">
                          {preview.columns.map((c) => (
                            <th key={c.name} className="px-2.5 py-1.5 whitespace-nowrap">
                              {c.name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 text-slate-200">
                        {preview.previewRows.map((row, idx) => (
                          <tr key={idx}>
                            {preview.columns.map((c) => (
                              <td key={c.name} className="px-2.5 py-1 whitespace-nowrap">
                                {row[c.name] === null || row[c.name] === undefined ? (
                                  <span className="text-slate-500 italic">NULL</span>
                                ) : (
                                  String(row[c.name])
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
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={handleClose}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-300 bg-slate-900 hover:bg-slate-800 border border-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!preview || importing || !tableName.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{importing ? 'Importing...' : 'Import Into Workspace'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
