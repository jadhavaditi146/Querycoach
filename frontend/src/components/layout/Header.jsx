import { useState } from 'react';
import { Menu, UserPlus, User, Check } from 'lucide-react';
import { useStudent } from '../../context/useStudent';

export default function Header({ onOpenSidebar, title }) {
  const { students, studentId, selectStudent, createStudent } = useStudent();
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim() || creating) return;
    setCreating(true);
    try {
      await createStudent(newName.trim());
      setNewName('');
      setShowNewForm(false);
    } finally {
      setCreating(false);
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
        {showNewForm ? (
          <form onSubmit={handleCreate} className="flex items-center gap-1.5">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Learner name..."
              className="w-28 sm:w-44 px-2.5 py-1.5 text-xs rounded-lg bg-slate-900 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              autoFocus
            />
            <button
              type="submit"
              disabled={creating || !newName.trim()}
              className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white"
              title="Create learner"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="px-2 py-1 text-xs text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
          </form>
        ) : (
          <>
            <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2 sm:px-2.5 py-1.5 min-w-0">
              <User className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <select
                aria-label="Active learner"
                value={studentId}
                onChange={(e) => selectStudent(Number(e.target.value))}
                className="bg-transparent text-xs sm:text-sm text-slate-200 focus:outline-none cursor-pointer max-w-[115px] sm:max-w-[210px] md:max-w-none truncate"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id} className="bg-slate-900 text-slate-100">
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShowNewForm(true)}
              className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-300 transition-colors shrink-0"
              title="Add new learner profile"
            >
              <UserPlus className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden sm:inline">New Learner</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
