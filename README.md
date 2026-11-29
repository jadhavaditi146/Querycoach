# QueryCoach 
### Your Personal AI-Powered SQL Learning Companion

**QueryCoach** is an AI-powered adaptive learning platform designed to help students master SQL through personalized learning experiences.

Unlike traditional coding platforms that simply tell students whether their queries are correct or incorrect, QueryCoach identifies underlying conceptual weaknesses, provides personalized explanations, generates targeted exercises and tracks actual learning improvement.

> Don't just learn SQL. Understand where you struggle, improve your skills and prove your mastery.

---

##  Problem Statement

**Track C3 — A Tutor for Every Learner**

Traditional SQL learning platforms often provide the same exercises and explanations to every student, regardless of their individual understanding.

Students frequently struggle with concepts such as JOINs, GROUP BY, aggregate functions and query filtering. They may memorize syntax without understanding the underlying concepts.

Most platforms identify incorrect answers but fail to identify why students repeatedly make the same mistakes.

##  Our Solution

QueryCoach introduces personalized, AI-powered SQL learning.

It analyzes student performance, identifies conceptual weaknesses and adapts the learning experience to address individual knowledge gaps.

The goal is not simply to help students write correct queries, but to ensure they genuinely understand SQL concepts and can apply them independently.

##  Key Features

### 1. Smart Diagnostic Assessment
- Assess students' existing SQL knowledge.
- Evaluate concept-wise performance.
- Identify strengths and weaknesses.
- Generate personalized learning profiles.

### 2. Interactive SQL Playground
- Write SQL queries in an interactive editor.
- Execute queries against predefined datasets.
- View query results instantly.
- Receive execution errors and feedback.

### 3. AI-Powered Mistake Analyzer
- Analyze incorrect SQL submissions.
- Identify likely conceptual misunderstandings.
- Explain mistakes in simple language.
- Provide progressive hints instead of immediately revealing answers.

### 4. Adaptive Learning Path
- Recommend exercises based on individual weaknesses.
- Adjust exercise difficulty.
- Provide targeted practice.
- Verify understanding through fresh questions.

### 5. Learning Analytics
- Track assessment performance.
- Monitor concept-wise progress.
- Identify repeated mistakes.
- Compare pre-assessment and post-assessment scores.
- Measure learning improvement.

## 📚 SQL Topics Covered

Our initial learning modules focus on:

- SELECT and DISTINCT
- WHERE and filtering conditions
- ORDER BY and LIMIT
- Aggregate functions
- GROUP BY and HAVING
- INNER JOIN and LEFT JOIN

Additional SQL concepts may be introduced in future versions.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, Vite |
| Styling | Tailwind CSS |
| Code Editor | Monaco Editor |
| Backend | Node.js, Express.js |
| Database | SQLite |
| AI Integration | Gemini API / Open-source LLMs |
| Data Visualization | Recharts |
| Version Control | Git and GitHub |
| Deployment | Vercel / Render |

##  Application Architecture

The application follows a modular architecture:

1. **Frontend:** Provides the student dashboard, assessments, SQL playground and learning analytics.
2. **Backend:** Handles API requests, assessment logic, SQL execution and learning progress.
3. **SQL Evaluation Engine:** Executes queries and validates results using predefined test cases.
4. **AI Service:** Analyzes conceptual mistakes and generates personalized explanations and hints.
5. **Learning Engine:** Tracks student performance and recommends appropriate exercises.

## 🎯 What Makes QueryCoach Different?

Traditional SQL learning platforms focus on whether a student gets an answer right.

QueryCoach focuses on understanding why a student gets an answer wrong.

Our key differentiator is the combination of:

- Conceptual misconception detection.
- Personalized AI explanations.
- Adaptive exercise recommendations.
- Concept-level mastery tracking.
- Measurable learning outcomes.

**Our objective is to move students from memorizing SQL syntax to genuinely understanding and applying SQL concepts.**

##  Measuring Learning Outcomes

We aim to evaluate QueryCoach using real student interactions.

Key evaluation metrics include:

- Pre-assessment versus post-assessment scores.
- Improvement in concept-wise mastery.
- Reduction in repeated mistakes.
- Independent problem-solving accuracy.
- Number of concepts successfully mastered.

Actual results will be collected through student testing.

##  Team

Built by a two-member team for the LLM Apps hackathon.

- **Developer 1:** Frontend and Learning Experience
- **Developer 2:** Backend, AI Integration and Learning Engine

##  Future Scope

- Expand support to Python, Java and other programming languages.
- Introduce personalized DSA learning.
- Add voice-based AI tutoring.
- Introduce institution-level learning analytics.
- Build instructor dashboards.
- Support more advanced SQL topics and real-world datasets.

---

## 🚀 Getting Started

### Prerequisites

- Node.js ≥ 18 (verified on Node.js with built-in `node:test`)
- npm

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

The API server initializes both SQLite databases (`backend/data/querycoach.db` and `backend/data/exercises.db`) automatically on first startup and runs at `http://localhost:3000`. (If port `3000` is reserved on Windows with `EACCES`, set `PORT=3050` in `backend/.env` and `VITE_API_TARGET=http://localhost:3050` when running the frontend.)

**Environment Variables (`backend/.env`):**
- `PORT` — API port (default: `3000`)
- `GEMINI_API_KEY` — Optional Google Gemini API key for AI-powered misconception explanations. When omitted or unavailable, QueryCoach automatically falls back to its deterministic SQL misconception analyzer.
- `FRONTEND_URL` — Allowed CORS origin (default: `http://localhost:5173`)

### 2. Frontend Setup

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` (Vite proxies `/api/*` requests to `http://localhost:3000`).

### 3. Optional Demo Learner Data

To explore populated dashboards, analytics charts, misconception patterns, and pre/post score gains immediately without touching the clean onboarding flow for `Default Student`, run:

```bash
cd backend
npm run seed:demo
```

This creates **Demo Student (Sarah Chen)** with completed diagnostic and post assessments, practice submissions, misconception logs, and learning sessions evaluated through the real SQL engine. Use the **Active Learner** switcher in the top header to switch between `Default Student` and `Demo Student (Sarah Chen)`.

### 4. Tests, Linting & Production Build

```bash
# Backend integration & SQL security tests (57 tests)
cd backend
npm test

# Frontend lint & production bundle
cd frontend
npm run lint
npm run build
```

> **Note:** Running `npm test` recreates clean `querycoach.db` and `exercises.db` files for test isolation. Re-run `npm run seed:demo` afterward if you want the demo learner profile back.

### 5. Key API Endpoints

| Route | Purpose |
|---|---|
| `GET /api/health` | Service status & Gemini configuration check |
| `GET /api/sql/schema` | Sample employee DB schema metadata (`departments`, `employees`, `projects`, `employee_projects`) |
| `POST /api/sql/execute` | Hardened read-only `SELECT` SQL execution |
| `GET /api/exercises` & `POST /api/exercises/:id/submit` | 28 concept-mapped exercises, deterministic grading, submission persistence & mistake analysis |
| `POST /api/assessments/start` & `:id/submit` | Diagnostic / post assessment sessions with non-repeating retake selection |
| `GET /api/assessments/history` & `/comparison` | Persistent assessment history & pre/post concept comparison |
| `GET /api/progress` & `/analytics` | Concept mastery, weakness detection, accuracy trends & misconception patterns |
| `GET /api/recommendations` & `/lessons` | Adaptive exercise recommendations & structured concept modules |
| `POST /api/analyze` | Misconception diagnosis & 3 progressive hints (Gemini + deterministic fallback) |

### 6. Deployment Notes

- **Backend (Render / Railway / Node host):** Set root directory to `backend`, build command `npm install`, start command `npm start`, and configure `PORT`, `FRONTEND_URL`, and optional `GEMINI_API_KEY`.
- **Frontend (Vercel / Netlify / Static host):** Set root directory to `frontend`, build command `npm run build`, output directory `dist`, and route `/api/*` to the deployed backend URL.



