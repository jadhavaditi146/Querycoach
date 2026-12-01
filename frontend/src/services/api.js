/**
 * Centralized API client for QueryCoach backend.
 */

const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let data;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = data?.error?.message || data?.message || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  getHealth: () => request('/health'),

  // Authentication & Profile
  getMe: () => request('/auth/me'),
  getProfile: () => request('/auth/profile'),
  updateProfile: (name) =>
    request('/auth/profile', { method: 'PATCH', body: JSON.stringify({ name }) }),
  register: ({ name, email, password }) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  login: ({ email, password }) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  loginAsGuest: () => request('/auth/guest', { method: 'POST' }),
  logout: () => request('/auth/logout', { method: 'POST' }),

  // Students & Progress
  listStudents: () => request('/progress/students'),
  createStudent: (name) =>
    request('/progress/students', { method: 'POST', body: JSON.stringify({ name }) }),
  getProgress: (studentId = 1) => request(`/progress?studentId=${studentId}`),
  getAnalytics: (studentId = 1) => request(`/progress/analytics?studentId=${studentId}`),

  // Recommendations & Lessons
  getRecommendations: (studentId = 1, limit = 5) =>
    request(`/recommendations?studentId=${studentId}&limit=${limit}`),
  getLessons: (studentId = 1) => request(`/recommendations/lessons?studentId=${studentId}`),

  // SQL Playground
  getSchema: () => request('/sql/schema'),
  executeSql: (query) =>
    request('/sql/execute', { method: 'POST', body: JSON.stringify({ query }) }),
  resetWorkspace: () => request('/sql/reset-workspace', { method: 'POST' }),

  // Exercises
  getExercises: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.studentId) qs.set('studentId', params.studentId);
    if (params.concept) qs.set('concept', params.concept);
    if (params.difficulty) qs.set('difficulty', params.difficulty);
    const queryStr = qs.toString();
    return request(`/exercises${queryStr ? `?${queryStr}` : ''}`);
  },
  getExercise: (id, studentId = 1) => request(`/exercises/${id}?studentId=${studentId}`),
  submitExercise: (id, { studentId = 1, query }) =>
    request(`/exercises/${id}/submit`, {
      method: 'POST',
      body: JSON.stringify({ studentId, query }),
    }),

  // Assessments
  startAssessment: (studentId = 1, type = 'diagnostic', concept = null) =>
    request('/assessments/start', {
      method: 'POST',
      body: JSON.stringify({ studentId, type, ...(concept ? { concept } : {}) }),
    }),
  submitAssessment: (assessmentId, answers) =>
    request(`/assessments/${assessmentId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),
  getAssessmentHistory: (studentId = 1) =>
    request(`/assessments/history?studentId=${studentId}`),
  getPrePostComparison: (studentId = 1) =>
    request(`/assessments/comparison?studentId=${studentId}`),

  // AI Mistake Analyzer
  analyzeMistake: ({ studentId = 1, questionId, query, persist = false }) =>
    request('/analyze', {
      method: 'POST',
      body: JSON.stringify({ studentId, questionId, query, persist }),
    }),

  // Custom CSV Datasets (isolated per-user)
  listDatasets: () => request('/datasets'),
  previewCsv: ({ csvContent, fileName }) =>
    request('/datasets/preview', {
      method: 'POST',
      body: JSON.stringify({ csvContent, fileName }),
    }),
  importCsv: ({ csvContent, tableName, datasetName }) =>
    request('/datasets/import', {
      method: 'POST',
      body: JSON.stringify({ csvContent, tableName, datasetName }),
    }),
  getDatasetSchema: (id) => request(`/datasets/${id}/schema`),
  renameDataset: (id, { datasetName, tableName }) =>
    request(`/datasets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ datasetName, tableName }),
    }),
  deleteDataset: (id) => request(`/datasets/${id}`, { method: 'DELETE' }),
  executeDatasetSql: (id, query) =>
    request(`/datasets/${id}/execute`, {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),
};
