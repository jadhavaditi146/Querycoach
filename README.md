# QueryCoach — Your Personal AI-Powered SQL Learning Companion

> Live Demo: [Launch QueryCoach](https://querycoach-850bydjo1-jadhavaditi146-gmailcoms-projects.vercel.app)

> **Track C3: A Tutor for Every Learner** · LLM Apps Hackathon

QueryCoach is an adaptive SQL learning platform that helps students understand *why* a query is incorrect—not just whether it passed or failed. It combines SQL practice, concept-level performance tracking, misconception analysis, and targeted recommendations in one learning workflow.

**The learning loop:** Diagnose → Learn → Practise → Understand mistakes → Adapt → Measure progress.

---

## At a glance

- **Interactive SQL practice:** Write and run queries against a sample database.
- **Concept-aware evaluation:** Compare query results with expected results and classify common errors.
- **AI-assisted explanations:** Use Gemini to explain likely misconceptions and provide progressive hints, with a deterministic fallback when the AI service is unavailable.
- **Adaptive recommendations:** Prioritise weak concepts and prerequisites when suggesting what to practise next.
- **Progress analytics:** Track submissions, concept mastery, recurring misconceptions, and assessment changes over time.

## Product walkthrough

The screenshots below follow the journey a learner takes through QueryCoach.

### 1. Learning dashboard — understand where to start

The dashboard brings together learner progress, exercise activity, weak concepts, recommended next steps, and recent submissions. It gives the learner a starting point instead of presenting a generic list of SQL questions.

![QueryCoach learning dashboard](assets/dashboard-overview.png)

### 2. Diagnostic assessment — establish a baseline

The diagnostic assessment checks the learner's understanding across mapped SQL concepts. The result becomes a baseline that can be compared with a later assessment.

![Diagnostic and post-assessment screen](assets/diagnostic-assessment.png)

### 3. SQL playground — practise with real queries

Learners choose a guided exercise or use the SQL sandbox, write a query in the editor, inspect the available schema, and run or submit their work. The backend executes practice queries against the read-only sample database and evaluates exercise submissions against expected results.

![SQL playground with query results](assets/sql-playground-results.png)

### 4. Mistake analysis — understand the misconception

When a submission is incorrect, QueryCoach records the error category and presents an explanation to help the learner understand the gap. The AI-assisted analyser can generate progressive hints; the deterministic analyser provides a fallback if Gemini is not configured or unavailable.

![SQL mistake analysis and feedback](assets/sql-mistake-analysis.png)

### 5. Concept lessons — revise before trying again

The lesson area groups learning material by SQL concept. Each module includes a core syntax pattern, a worked example using a separate context, skills to practise, and common mistakes to avoid.

![SQL concept lessons](assets/concept-lessons.png)

![Worked example and concept explanation](assets/lesson-worked-example.png)

### 6. Weakness tracking — focus practice

The dashboard highlights concepts with low mastery and repeated misconception patterns. These signals help the learner decide what needs revision next.

![Detected weaknesses and recent submissions](assets/dashboard-weaknesses.png)

![Misconception insights and imported datasets](assets/misconception-insights.png)

### 7. Learning analytics — review progress

Analytics visualise concept mastery, accuracy trends, misconception patterns, and assessment comparisons. This helps learners review progress across multiple practice sessions rather than relying on a single score.

![QueryCoach learning analytics](assets/learning-analytics.png)

---

## Problem statement

Traditional SQL practice tools often provide the same exercises to every learner and stop at showing whether a query is correct. A student may repeatedly make the same conceptual mistake—such as selecting the wrong columns, applying a filter incorrectly, or misunderstanding a join—without receiving guidance on the underlying reason.

QueryCoach addresses this by connecting assessment results, query evaluation, misconception analysis, and targeted practice.

## How QueryCoach works

1. **Assess:** A learner takes a diagnostic assessment. Responses are mapped to SQL concepts and scored.
2. **Practise:** The learner solves guided exercises or explores SQL in the sandbox.
3. **Evaluate:** The backend executes the query safely. For guided exercises, the evaluator compares the returned data with the expected result.
4. **Diagnose:** Incorrect submissions are classified using SQL error evidence and misconception rules. Gemini can add a natural-language explanation and progressive hints.
5. **Adapt:** The learning engine identifies weak concepts, considers prerequisites and exercise difficulty, and recommends the next practice activity.
6. **Measure:** Submissions, mastery, misconception history, and assessment results are persisted for the dashboard and analytics views.

## Application architecture

```text
React + Vite frontend
        │
        │ HTTP requests (/api/*)
        ▼
Node.js + Express API
        │
        ├── Assessment engine ──► concept-mapped scoring and retakes
        ├── SQL execution ──────► read-only SQLite practice database
        ├── Query evaluator ────► expected-result comparison
        ├── Misconception service ► Gemini API / deterministic fallback
        ├── Learning engine ────► weakness detection and recommendations
        └── Progress services ──► mastery, history and analytics
                    │
                    ▼
           SQLite application database
```

### Main components

| Component | Responsibility |
|---|---|
| React frontend | Dashboard, assessments, lessons, SQL playground, and analytics UI |
| Express API | Routes requests and coordinates assessment, execution, analysis, and progress services |
| SQL execution service | Runs validated, read-only practice queries with execution safeguards |
| Query evaluator | Compares query output with expected results for guided exercises |
| AI analyser | Uses Gemini for misconception explanations and hints; falls back to deterministic rules |
| Learning engine | Detects weak concepts and recommends suitable exercises based on performance and prerequisites |
| SQLite databases | Persist learner activity separately from the read-only practice dataset |

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite 8, React Router |
| Styling and UI | Tailwind CSS 4, Lucide React |
| SQL editor | Monaco Editor (`@monaco-editor/react`) |
| Backend | Node.js, Express 5 |
| Database | SQLite with `better-sqlite3` |
| AI integration | Google Gemini API (Gemini 2.0 Flash) with deterministic fallback analysis |
| Charts | Recharts |
| Testing | Node.js built-in test runner (`node:test`), ESLint |
| Version control | Git and GitHub |

## SQL learning coverage

The implemented exercise bank maps practice to core SQL concepts, including:

- `SELECT` and `DISTINCT`
- `WHERE` and filtering
- `ORDER BY` and `LIMIT`
- Aggregate functions
- `GROUP BY` and `HAVING`
- `INNER JOIN` and `LEFT JOIN`

The project audit documents **28 concept-mapped exercises across 7 concept areas**. Lesson content and assessment coverage may be expanded as the project evolves.

## Data and safety design

- The application uses a separate SQLite database for learner/application records and a practice database for SQL exercises.
- The practice database is opened read-only by the SQL execution service.
- SQL execution is restricted to validated, single-statement `SELECT` queries, with row and execution-time safeguards.
- Guided exercise grading is deterministic: the evaluator compares query output with the expected result rather than asking the LLM to decide whether an answer is correct.
- Gemini is used for explanations and hints—not as the SQL execution engine.
- If `GEMINI_API_KEY` is missing or the AI service is unavailable, the deterministic misconception analyser keeps the feedback workflow usable.

## Getting started

### Prerequisites

- Node.js 18 or later
- npm

### 1. Start the backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

The backend starts on `http://localhost:3000` by default and initialises the SQLite databases on first startup.

**Backend environment variables** (`backend/.env`):

| Variable | Purpose | Default / requirement |
|---|---|---|
| `PORT` | Backend port | `3000` |
| `GEMINI_API_KEY` | Enables Gemini-powered explanations | Optional; deterministic fallback is used when unavailable |
| `FRONTEND_URL` | Allowed frontend CORS origin | `http://localhost:5173` |

Keep API keys in the backend environment. Do not commit `.env` files.

### 2. Start the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite development server proxies `/api/*` requests to the backend.

If port `3000` is unavailable, set `PORT=3050` in `backend/.env` and configure `VITE_API_TARGET=http://localhost:3050` for the frontend.

### 3. Load optional demo data

To populate a demo learner profile with assessment history, practice submissions, misconception records, and analytics data:

```bash
cd backend
npm run seed:demo
```

Use the learner switcher in the app to view the demo profile. This is optional; a clean learner profile is available for a fresh walkthrough.

### 4. Run checks

```bash
# Backend integration and SQL security tests
cd backend
npm test

# Frontend lint and production build
cd frontend
npm run lint
npm run build
```

The backend test suite contains 57 integration tests. Running the tests recreates clean test databases; rerun `npm run seed:demo` if you want the demo profile populated afterward.

## Key API endpoints

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Backend health and Gemini configuration status |
| `GET /api/sql/schema` | Returns sample database schema metadata |
| `POST /api/sql/execute` | Executes validated read-only SQL |
| `GET /api/exercises` | Lists concept-mapped exercises |
| `POST /api/exercises/:id/submit` | Submits and evaluates an exercise; persists the result and analysis |
| `POST /api/assessments/start` | Starts a diagnostic or post-assessment session |
| `POST /api/assessments/:id/submit` | Submits assessment responses |
| `GET /api/assessments/history` | Returns assessment history |
| `GET /api/assessments/comparison` | Returns pre/post assessment comparison |
| `GET /api/progress` | Returns concept mastery and learner progress |
| `GET /api/analytics` | Returns learning analytics and misconception patterns |
| `GET /api/recommendations` | Returns targeted exercise recommendations |
| `GET /api/lessons` | Returns structured SQL concept lessons |
| `POST /api/analyze` | Analyses a query misconception and returns progressive hints |

## Deployment overview

- **Backend:** Deploy the `backend` directory to a Node.js host such as Render or Railway. Set the build command to `npm install`, the start command to `npm start`, and configure `PORT`, `FRONTEND_URL`, and optionally `GEMINI_API_KEY`.
- **Frontend:** Deploy the `frontend` directory to a static frontend host such as Vercel or Netlify. Set the build command to `npm run build`, the output directory to `dist`, and configure the production API proxy or API base URL to point to the deployed backend.

Update CORS and API routing for the production frontend URL before deployment.

## Interview-ready project explanation

### 30-second introduction

> QueryCoach is an adaptive SQL learning platform built to help students understand the reasons behind their SQL mistakes. It includes diagnostic assessments, an interactive SQL playground, concept-based lessons, and learning analytics. The backend safely executes read-only SQL and evaluates exercise results deterministically. For incorrect submissions, a Gemini-powered analyser can explain the likely misconception and provide progressive hints, with a rule-based fallback if the AI service is unavailable. The platform then uses performance data to identify weak concepts and recommend targeted practice.

### Architecture in one sentence

> The React frontend sends requests to an Express API; the backend coordinates the assessment and learning services, executes and evaluates SQL against a read-only SQLite practice database, stores learner progress in the application database, and calls Gemini only for natural-language mistake explanations and hints.

### What to highlight in an interview

1. **Safety:** Why the SQL playground is read-only and why query validation, single-statement restrictions, row limits, and time limits matter.
2. **Evaluation:** Why expected-result comparison is deterministic and separate from LLM-generated explanations.
3. **AI fallback:** How the app remains usable when Gemini is not configured or the external service fails.
4. **Adaptivity:** How concept-level performance and prerequisite-aware recommendations guide the next exercise.
5. **Measurement:** How assessment history, submissions, and mastery data support progress tracking.

### Suggested live-demo flow

1. Open the dashboard and point out the weak-concept and recommended-next-step sections.
2. Open Assessments and explain how the diagnostic establishes a baseline.
3. Open Lessons to show the concept guide and worked example.
4. Open SQL Playground, choose a guided exercise, write a query, and run/submit it.
5. Show the result and mistake explanation; explain the Gemini plus deterministic fallback approach.
6. Return to the dashboard or Analytics to show how practice activity updates learner progress.

---

## Team

Built by a two-member team for the LLM Apps hackathon. Update this section with the final team member names and individual contributions before publishing if you want to credit each contributor.

## Future scope

- Expand the SQL concept library and exercise bank.
- Add instructor dashboards and cohort-level analytics.
- Support more real-world datasets and database dialects.
- Extend the adaptive tutoring approach to other programming and data skills.
- Explore voice-based tutoring and additional accessibility features.

---

**QueryCoach: Learn the query. Understand the mistake. Master the concept.**
