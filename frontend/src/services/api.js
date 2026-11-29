/**
 * Centralized API client for QueryCoach backend.
 */

const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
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
  startAssessment: (studentId = 1, type = 'diagnostic') =>
    request('/assessments/start', {
      method: 'POST',
      body: JSON.stringify({ studentId, type }),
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
};
