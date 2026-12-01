/**
 * AI-Powered SQL Misconception Analyzer.
 * Uses Gemini API when GEMINI_API_KEY is available, with automatic deterministic fallback.
 *
 * CRITICAL DESIGN RULE:
 *   The AI NEVER determines correctness. Deterministic queryEvaluator.js decides correctness first,
 *   and its structured evidence is passed to the AI to diagnose *why* the learner erred.
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const { getConceptById } = require('../data/concepts');
const { getQuestionById } = require('../data/questions');
const { evaluateQuery } = require('./queryEvaluator');
const { analyzeDeterministically } = require('./fallbackAnalyzer');
const { recordMisconception } = require('./performanceTracker');

const GEMINI_TIMEOUT_MS = 10000;

function buildAnalysisPrompt({ question, studentQuery, evaluation, conceptMeta }) {
  return `You are QueryCoach, an empathetic and concise SQL tutor.
A deterministic query evaluator has ALREADY checked the student's SQL query and marked it INCORRECT.
Do NOT re-judge correctness and do NOT give away the full solution query verbatim.

Context:
- Concept: ${conceptMeta ? conceptMeta.name : question.concept}
- Problem Prompt: ${question.prompt}
- Student Query:
${studentQuery}
- Reference Solution (do not copy verbatim into hints):
${question.expectedSql}
- Deterministic Evaluator Evidence:
  - Error Type: ${evaluation.errorType}
  - Summary: ${evaluation.summary}
  - Expected Columns: ${JSON.stringify(evaluation.expectedColumns)}
  - Actual Columns: ${JSON.stringify(evaluation.actualColumns)}
  - Expected Row Count: ${evaluation.expectedRowCount}
  - Actual Row Count: ${evaluation.actualRowCount}
  - Execution Error: ${evaluation.executionError || 'None'}

Respond strictly in valid JSON with this exact schema (no markdown fences):
{
  "misconceptionType": "short_snake_case_identifier",
  "misconception": "One concise sentence describing the student's conceptual misunderstanding",
  "explanation": "2-3 beginner-friendly sentences explaining the conceptual mistake based on the evaluator evidence without revealing the full answer.",
  "hints": [
    "Hint 1: Gentle conceptual nudge",
    "Hint 2: Specific clause or logic clue referencing their mistake",
    "Hint 3: Partial SQL structure correction step without pasting the full solution"
  ]
}`;
}

function parseGeminiJson(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const parsed = JSON.parse(cleaned);
  if (
    !parsed ||
    typeof parsed.misconceptionType !== 'string' ||
    typeof parsed.explanation !== 'string' ||
    !Array.isArray(parsed.hints) ||
    parsed.hints.length < 3
  ) {
    throw new Error('Malformed JSON schema from Gemini');
  }
  const hints = parsed.hints.slice(0, 3).map((h) => String(h).trim());
  return {
    misconceptionType: parsed.misconceptionType.trim().slice(0, 80),
    misconception: typeof parsed.misconception === 'string' && parsed.misconception.trim()
      ? parsed.misconception.trim()
      : null,
    explanation: parsed.explanation.trim(),
    hints,
  };
}

/**
 * Analyzes an incorrect student SQL submission and stores misconception history.
 */
async function analyzeMistake({
  studentId = 1,
  questionId,
  studentQuery,
  evaluation: providedEvaluation = null,
  persist = true,
}) {
  const question = getQuestionById(questionId);
  if (!question) {
    const err = new Error(`Question '${questionId}' not found`);
    err.statusCode = 404;
    throw err;
  }

  const evaluation = providedEvaluation || evaluateQuery(question, studentQuery);
  const conceptMeta = getConceptById(question.concept);

  if (evaluation.isCorrect) {
    return {
      isCorrect: true,
      source: 'evaluator',
      misconceptionType: null,
      summary: evaluation.summary,
      explanation: 'Your query matched the expected output! No misconception detected.',
      hints: [],
      recommendedConcept: question.concept,
      recommendedConceptName: conceptMeta ? conceptMeta.name : question.concept,
      recommendedPractice: null,
      evaluation,
    };
  }

  const fallback = analyzeDeterministically({ question, studentQuery, evaluation });
  let analysis = fallback;

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (apiKey) {
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
      const prompt = buildAnalysisPrompt({ question, studentQuery, evaluation, conceptMeta });

      const aiResult = await Promise.race([
        model.generateContent(prompt),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Gemini request timed out')), GEMINI_TIMEOUT_MS)
        ),
      ]);

      const text = aiResult?.response?.text?.();
      const parsed = parseGeminiJson(text);

      analysis = {
        ...fallback,
        source: 'gemini',
        misconceptionType: parsed.misconceptionType || fallback.misconceptionType,
        misconception: parsed.misconception || fallback.misconception,
        explanation: parsed.explanation,
        hint1: parsed.hints[0],
        hint2: parsed.hints[1],
        hint3: parsed.hints[2],
        hints: parsed.hints,
      };
    } catch (err) {
      console.warn('[AI Analyzer] Falling back to deterministic analyzer:', err.message);
      analysis = {
        ...fallback,
        aiFallbackReason: 'AI provider unavailable; deterministic tutor used.',
      };
    }
  }

  if (persist) {
    recordMisconception({
      studentId,
      concept: question.concept,
      exerciseId: question.id,
      studentQuery,
      misconceptionType: analysis.misconceptionType,
      explanation: analysis.explanation,
    });
  }

  return {
    isCorrect: false,
    ...analysis,
    evaluation,
  };
}

module.exports = {
  analyzeMistake,
};
