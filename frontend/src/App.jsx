import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { StudentProvider } from './context/StudentContext';
import { useStudent } from './context/useStudent';
import ErrorBoundary from './components/common/ErrorBoundary';
import Layout from './components/layout/Layout';

const Auth = lazy(() => import('./pages/Auth'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Assessment = lazy(() => import('./pages/Assessment'));
const Playground = lazy(() => import('./pages/Playground'));
const Lessons = lazy(() => import('./pages/Lessons'));
const Analytics = lazy(() => import('./pages/Analytics'));

function RouteLoader() {
  return (
    <div className="space-y-4">
      <div className="h-32 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-28 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />
        <div className="h-28 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />
        <div className="h-28 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse" />
      </div>
    </div>
  );
}

function ProtectedShell() {
  const { authenticated, loadingAuth } = useStudent();

  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-[#020617] p-6">
        <RouteLoader />
      </div>
    );
  }

  if (!authenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Layout>
      <ErrorBoundary>
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/assessment" element={<Assessment />} />
            <Route path="/playground" element={<Playground />} />
            <Route path="/lessons" element={<Lessons />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </Layout>
  );
}

function PublicAuthRoute() {
  const { authenticated, loadingAuth } = useStudent();
  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-[#020617] p-6">
        <RouteLoader />
      </div>
    );
  }
  if (authenticated) {
    return <Navigate to="/" replace />;
  }
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#020617]" />}>
      <Auth />
    </Suspense>
  );
}

export default function App() {
  return (
    <StudentProvider>
      <Routes>
        <Route path="/login" element={<PublicAuthRoute />} />
        <Route path="/*" element={<ProtectedShell />} />
      </Routes>
    </StudentProvider>
  );
}
