import { useState } from 'react';
import { Database, Upload, Trash2, Pencil, Check, X } from 'lucide-react';
import { api } from '../../services/api';

export default function DatasetManagerPanel({
  datasets,
  activeDatasetId,
  onSelectDataset,
  onOpenImportModal,
  onDatasetsChanged,
}) {
  const [editingId, setEditingId] = useState(null);
  const [editDatasetName, setEditDatasetName] = useState('');
  const [editTableName, setEditTableName] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  const startRename = (ds) => {
    setEditingId(ds.id);
    setEditDatasetName(ds.datasetName);
    setEditTableName(ds.tableName);
    setError(null);
  };

  const handleRenameSubmit = async (dsId) => {
    if (!editTableName.trim() || busyId) return;
    setBusyId(dsId);
    setError(null);
    try {
      const res = await api.renameDataset(dsId, {
        datasetName: editDatasetName.trim() || editTableName.trim(),
        tableName: editTableName.trim(),
      });
      setEditingId(null);
      onDatasetsChanged(res.dataset);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (ds) => {
    if (busyId) return;
    setBusyId(ds.id);
    setError(null);
    try {
      await api.deleteDataset(ds.id);
      if (activeDatasetId === ds.id) {
        onSelectDataset(null);
      }
      onDatasetsChanged(null, ds.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-blue-400" />
          <h3 className="text-xs sm:text-sm font-semibold text-slate-100">Active Dataset</h3>
        </div>
        <button
          type="button"
          onClick={onOpenImportModal}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white transition-colors"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Import CSV</span>
        </button>
      </div>

      {error && (
        <div className="rounded-md border border-rose-500/30 bg-rose-950/25 px-2.5 py-1.5 text-[11px] text-rose-200">
          {error}
        </div>
      )}

      <div className="space-y-1.5">
        <button
          type="button"
          onClick={() => onSelectDataset(null)}
          className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors flex items-center justify-between ${
            activeDatasetId === null
              ? 'bg-indigo-600/15 border-indigo-500/40 text-indigo-200'
              : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-900'
          }`}
        >
          <span className="font-medium truncate">Employee Sample DB (Built-in)</span>
          <span className="text-[10px] text-slate-400 shrink-0">4 tables</span>
        </button>

        {datasets.map((ds) => (
          <div
            key={ds.id}
            className={`rounded-lg border p-2.5 space-y-1.5 transition-colors ${
              activeDatasetId === ds.id
                ? 'bg-blue-600/15 border-blue-500/40'
                : 'bg-slate-900/50 border-slate-800'
            }`}
          >
            {editingId === ds.id ? (
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={editDatasetName}
                  onChange={(e) => setEditDatasetName(e.target.value)}
                  placeholder="Dataset label"
                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs text-slate-100"
                />
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={editTableName}
                    onChange={(e) => setEditTableName(e.target.value.toLowerCase())}
                    placeholder="table_name"
                    className="flex-1 px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-xs text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => handleRenameSubmit(ds.id)}
                    disabled={busyId === ds.id}
                    className="p-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white"
                    title="Save rename"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="p-1.5 rounded bg-slate-800 text-slate-300"
                    title="Cancel"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectDataset(ds)}
                  className="flex-1 min-w-0 text-left"
                >
                  <span className="block text-xs font-medium text-slate-100 truncate">
                    {ds.datasetName}
                  </span>
                  <span className="block text-[10px] font-mono text-slate-400 truncate">
                    {ds.tableName} · {ds.rowCount} rows · {ds.columns?.length || 0} cols
                  </span>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => startRename(ds)}
                    disabled={busyId === ds.id}
                    className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                    title="Rename dataset or table"
                    aria-label="Rename dataset"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(ds)}
                    disabled={busyId === ds.id}
                    className="p-1 rounded text-slate-400 hover:text-rose-300 hover:bg-rose-950/30"
                    title="Delete dataset"
                    aria-label="Delete dataset"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
