import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

const routeTitles = {
  '/': 'Learning Dashboard',
  '/assessment': 'Diagnostic & Post Assessments',
  '/playground': 'Interactive SQL Playground',
  '/lessons': 'SQL Concept Lessons',
  '/analytics': 'Learning Analytics',
};

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const title = routeTitles[location.pathname] || 'QueryCoach';

  return (
    <div className="min-h-screen flex bg-[#070b14] text-slate-100">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <Header onOpenSidebar={() => setSidebarOpen(true)} title={title} />
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
