/**
 * Deterministic SQL Misconception Analyzer (Fallback Engine).
 * Runs whenever GEMINI_API_KEY is absent, invalid, or the AI provider is unavailable.
 * Uses deterministic evaluator evidence + SQL AST/pattern inspection.
 */

const { getConceptById } = require('../data/concepts');
const { getQuestionsByConcept } = require('../data/questions');

/**
 * Inspects student SQL + evaluator evidence to classify likely conceptual misconceptions.
 */
function detectMisconceptionPattern(question, studentQuery, evaluation) {
  const upperSql = (studentQuery || '').toUpperCase();
  const errMsg = (evaluation.executionError || '').toLowerCase();
  const concept = question.concept;

  // 1. Security restriction triggered
  if (evaluation.errorType === 'security_error') {
    return {
      misconceptionType: 'unsafe_or_disallowed_sql',
      explanation:
        'Your query used a statement or keyword that is blocked in the read-only learning sandbox. Practice exercises only require single SELECT queries against the employee tables.',
    };
  }

  // 2. Comparing NULL with = or != instead of IS NULL / IS NOT NULL
  if (/(=|!=|<>)\s*NULL\b/i.test(studentQuery || '')) {
    return {
      misconceptionType: 'null_equality_comparison',
      explanation:
        'In SQL, NULL represents an unknown value, so `= NULL` or `!= NULL` always evaluates to unknown (never true). Use `IS NULL` or `IS NOT NULL` to test for missing values.',
    };
  }

  // 3. Aggregate inside WHERE clause instead of HAVING
  if (
    /\bWHERE\b[\s\S]*\b(COUNT|SUM|AVG|MIN|MAX)\s*\(/i.test(studentQuery || '') ||
    errMsg.includes('misuse of aggregate')
  ) {
    return {
      misconceptionType: 'aggregate_in_where',
      explanation:
        'Aggregate functions like COUNT(), SUM(), and AVG() cannot be used inside a WHERE clause because WHERE filters individual rows before grouping happens. Filter grouped results with HAVING instead.',
    };
  }

  // 4. Execution / syntax error analysis
  if (evaluation.errorType === 'execution_error') {
    if (errMsg.includes('no such column')) {
      return {
        misconceptionType: 'unknown_column_reference',
        explanation:
          `SQL could not find one of the column names you referenced (${evaluation.executionError}). Check the Schema Viewer for exact column spellings and table aliases.`,
      };
    }
    if (errMsg.includes('no such table')) {
      return {
        misconceptionType: 'unknown_table_reference',
        explanation:
          `One of the table names in your FROM or JOIN clause does not exist (${evaluation.executionError}). Available tables are departments, employees, projects, and employee_projects.`,
      };
    }
    if (errMsg.includes('ambiguous column name')) {
      return {
        misconceptionType: 'ambiguous_join_column',
        explanation:
          'When joining multiple tables that share a column name (such as `id` or `name`), qualify the column with a table alias like `e.id` or `d.name`.',
      };
    }
    return {
      misconceptionType: 'sql_syntax_error',
      explanation: `Your SQL query failed to parse or execute: ${evaluation.executionError}. Check clause order (SELECT -> FROM -> JOIN -> WHERE -> GROUP BY -> HAVING -> ORDER BY -> LIMIT) and punctuation.`,
    };
  }

  // 5. Column count or alias mismatch
  if (evaluation.errorType === 'column_count_mismatch') {
    return {
      misconceptionType: 'wrong_projection_columns',
      explanation: `The question expects ${evaluation.expectedColumns.length} column(s) (${evaluation.expectedColumns.join(', ')}), whereas your query returned ${evaluation.actualColumns.length}. Adjust your SELECT list to match only the requested columns.`,
    };
  }

  if (evaluation.errorType === 'column_name_mismatch') {
    return {
      misconceptionType: 'missing_or_wrong_alias',
      explanation: `Your query selected columns named [${evaluation.actualColumns.join(', ')}], but the prompt requires [${evaluation.expectedColumns.join(', ')}]. Use \`AS alias_name\` to name computed or joined columns accurately.`,
    };
  }

  // 6. Wrong sort order
  if (evaluation.errorType === 'wrong_order') {
    return {
      misconceptionType: 'incorrect_sort_direction',
      explanation:
        'Your query returned the exact right rows, but in the wrong order. Remember that ORDER BY defaults to ascending (ASC); add DESC when highest or latest values should come first.',
    };
  }

  // 7. Concept-specific misconception heuristics
  if (concept === 'select' && !upperSql.includes('DISTINCT') && evaluation.extraRowCount > 0) {
    return {
      misconceptionType: 'missing_distinct',
      explanation:
        'Your query returned duplicate values (`extra` rows compared to expected). When unique values are requested, add `DISTINCT` right after `SELECT`.',
    };
  }

  if (concept === 'leftjoin') {
    if (!upperSql.includes('LEFT') && (upperSql.includes('INNER JOIN') || upperSql.includes('JOIN'))) {
      return {
        misconceptionType: 'inner_instead_of_left_join',
        explanation:
          'You used an INNER JOIN, which drops rows that have no matching record in the right table. A LEFT JOIN preserves every row from the left table and fills unmatched columns with NULL.',
      };
    }
    if (/COUNT\s*\(\s*\*\s*\)/i.test(studentQuery || '') && /COUNT\s*\(\s*[a-z_]+\.[a-z_]+\s*\)/i.test(question.expectedSql)) {
      return {
        misconceptionType: 'count_star_with_left_join',
        explanation:
          'In a LEFT JOIN, `COUNT(*)` counts unmatched rows as 1 instead of 0 because the left-table row still exists. Count a non-null column from the right table (such as `COUNT(ep.project_id)`) so unmatched rows count as 0.',
      };
    }
    return {
      misconceptionType: 'left_join_filter_misplacement',
      explanation:
        'Check how you joined and filtered unmatched rows. When finding rows with no match in a LEFT JOIN, keep the join condition in `ON` and check `right_table.id IS NULL` in `WHERE`.',
    };
  }

  if (concept === 'innerjoin') {
    if (!upperSql.includes('JOIN')) {
      return {
        misconceptionType: 'missing_join_clause',
        explanation:
          'This task requires combining columns across multiple tables using `INNER JOIN ... ON` matching primary and foreign keys.',
      };
    }
    return {
      misconceptionType: 'incorrect_join_condition_or_filter',
      explanation:
        'Verify that your `ON` clause links the matching foreign key to the primary key (for example `e.department_id = d.id`) and that any row filter is placed in `WHERE`.',
    };
  }

  if (concept === 'groupby') {
    if (!upperSql.includes('GROUP BY')) {
      return {
        misconceptionType: 'missing_group_by',
        explanation:
          'To compute aggregates per category rather than a single overall total, add a `GROUP BY` clause listing the grouping column(s).',
      };
    }
    if (upperSql.includes('HAVING') === false && /HAVING/i.test(question.expectedSql)) {
      return {
        misconceptionType: 'missing_having_filter',
        explanation:
          'Your query grouped rows, but did not filter the resulting groups. Use `HAVING` after `GROUP BY` to keep only groups matching the aggregate condition.',
      };
    }
    return {
      misconceptionType: 'grouping_or_having_mismatch',
      explanation:
        'Review which rows are filtered in `WHERE` (before grouping), which columns appear in `GROUP BY`, and what aggregate condition is checked in `HAVING`.',
    };
  }

  if (concept === 'orderby' && /LIMIT/i.test(question.expectedSql) && !upperSql.includes('LIMIT')) {
    return {
      misconceptionType: 'missing_limit_clause',
      explanation:
        'You returned more rows than requested. Combine `ORDER BY` with `LIMIT N` at the end of the query to keep only the top N rows.',
    };
  }

  if (concept === 'where' && evaluation.errorType === 'empty_result') {
    return {
      misconceptionType: 'overly_restrictive_where',
      explanation:
        'Your WHERE condition matched 0 rows. Check string casing (SQLite string comparisons are case-sensitive), operator direction (`>` vs `>=`), and `AND`/`OR` precedence.',
    };
  }

  // Generic concept fallback
  const conceptMeta = getConceptById(concept);
  return {
    misconceptionType: `${concept}_logic_mismatch`,
    explanation: `Your query ran without syntax errors, but its result differed from expected (${evaluation.summary}). Review how ${conceptMeta ? conceptMeta.name : concept} applies to this problem.`,
  };
}

/**
 * Generates deterministic misconception analysis and 3 progressive hints.
 */
function analyzeDeterministically({ question, studentQuery, evaluation }) {
  const detected = detectMisconceptionPattern(question, studentQuery, evaluation);
  const conceptMeta = getConceptById(question.concept);

  // Build 3 progressive hints (nudge -> conceptual clue -> structural fix)
  const questionHints = Array.isArray(question.hints) ? question.hints : [];
  const hints = [
    questionHints[0] || `Focus on the ${conceptMeta ? conceptMeta.name : question.concept} requirement in the prompt.`,
    questionHints[1] || detected.explanation,
    questionHints[2] || `Compare your output (${evaluation.actualRowCount} row(s), columns: [${evaluation.actualColumns.join(', ') || 'none'}]) with the expected columns [${evaluation.expectedColumns.join(', ')}].`,
  ];

  // Suggest targeted follow-up practice in the same concept (easier or sibling exercise)
  const siblings = getQuestionsByConcept(question.concept).filter((q) => q.id !== question.id);
  const easierOrSibling =
    siblings.find((q) => q.difficulty < question.difficulty) ||
    siblings[0] ||
    null;

  return {
    source: 'deterministic',
    misconceptionType: detected.misconceptionType,
    summary: evaluation.summary,
    explanation: detected.explanation,
    hints,
    recommendedConcept: question.concept,
    recommendedConceptName: conceptMeta ? conceptMeta.name : question.concept,
    recommendedPractice: easierOrSibling
      ? { exerciseId: easierOrSibling.id, title: easierOrSibling.title, difficulty: easierOrSibling.difficulty }
      : null,
  };
}

module.exports = {
  analyzeDeterministically,
  detectMisconceptionPattern,
};
