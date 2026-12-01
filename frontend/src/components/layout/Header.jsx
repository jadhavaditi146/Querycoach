import { useState } from 'react';
import { Menu, User, LogOut, Pencil, Check, X } from 'lucide-react';
import { useStudent } from '../../context/useStudent';

export default function Header({ onOpenSidebar, title }) {
  const { activeStudent, logout, updateProfile } = useStudent();
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (!draftName.trim() || saving) return;
    setSaving(true);
    try {
      await updateProfile(draftName.trim());
      setEditingName(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <header className="min-h-16 px-3 sm:px-6 py-2 border-b border-slate-800/80 bg-[#0b1120]/90 backdrop-blur-xs flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-20">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="lg:hidden p-1.5 sm:p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 shrink-0"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-sm sm:text-lg font-semibold text-slate-100 truncate">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
        {editingName ? (
          <form onSubmit={handleSaveName} className="flex items-center gap-1.5">
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="Your name..."
              className="w-28 sm:w-44 px-2.5 py-1.5 text-xs rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-indigo-500"
              autoFocus
            />
            <button
              type="submit"
              disabled={saving || draftName.trim().length < 2}
              className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white"
              title="Save name"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setEditingName(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200"
              title="Cancel"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <>
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 min-w-0">
              <User className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <div className="min-w-0">
                <span className="block text-xs sm:text-sm font-medium text-slate-200 max-w-[115px] sm:max-w-[180px] truncate leading-tight">
                  {activeStudent?.name || 'Learner'}
                </span>
                <span className="hidden sm:block text-[10px] text-slate-400 max-w-[180px] truncate leading-tight">
                  {activeStudent?.isGuest ? 'Guest Session' : activeStudent?.email}
                </span>
              </div>
              {activeStudent && !activeStudent.isGuest && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftName(activeStudent.name || '');
                    setEditingName(true);
                  }}
                  className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                  title="Edit profile name"
                  aria-label="Edit profile name"
                >
                  <Pencil className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-300 transition-colors shrink-0"
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
