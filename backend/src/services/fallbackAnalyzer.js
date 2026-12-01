/**
 * Deterministic SQL Misconception Analyzer (Fallback Engine).
 * Runs whenever GEMINI_API_KEY is absent, invalid, or the AI provider is unavailable.
 * Uses deterministic evaluator evidence + SQL pattern inspection across all 13 concepts,
 * and attaches an independent teaching example (never exposing the exercise solution).
 */

const { getConceptById } = require('../data/concepts');
const { getQuestionsByConcept } = require('../data/questions');
const { getTeachingExampleForConcept } = require('../data/teachingExamples');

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
      misconception: 'Query uses a restricted write or system command',
      explanation:
        'Your query used a statement or keyword that is blocked in the read-only learning sandbox. Practice exercises only require single SELECT or WITH queries against the sample tables.',
    };
  }

  // 2. Misunderstanding NULL (= NULL / != NULL)
  if (/(=|!=|<>)\s*NULL\b/i.test(studentQuery || '')) {
    return {
      misconceptionType: 'misunderstanding_null',
      misconception: 'Student is comparing NULL using = or != instead of IS NULL',
      explanation:
        'In SQL, NULL represents an unknown value, so `= NULL` or `!= NULL` always evaluates to unknown (never true). Use `IS NULL` or `IS NOT NULL` to test for missing values.',
    };
  }

  // 3. Confusing WHERE and HAVING (aggregate inside WHERE)
  if (
    /\bWHERE\b[\s\S]*\b(COUNT|SUM|AVG|MIN|MAX)\s*\(/i.test(studentQuery || '') ||
    errMsg.includes('misuse of aggregate')
  ) {
    return {
      misconceptionType: 'confusing_where_and_having',
      misconception: 'Student placed an aggregate function inside WHERE instead of HAVING',
      explanation:
        'Aggregate functions like COUNT(), SUM(), and AVG() cannot be used inside a WHERE clause because WHERE filters individual rows before grouping happens. Filter grouped results with HAVING instead.',
    };
  }

  // 4. Execution / syntax error analysis
  if (evaluation.errorType === 'execution_error') {
    if (errMsg.includes('no such column')) {
      return {
        misconceptionType: 'unknown_column_reference',
        misconception: 'Query references a column name or alias that does not exist in scope',
        explanation:
          `SQL could not find one of the column names you referenced (${evaluation.executionError}). Check the Schema Viewer for exact column spellings and table aliases.`,
      };
    }
    if (errMsg.includes('no such table')) {
      return {
        misconceptionType: 'unknown_table_reference',
        misconception: 'Query references a non-existent table or misspelled CTE name',
        explanation:
          `One of the table names in your FROM or JOIN clause does not exist (${evaluation.executionError}). Available tables are departments, employees, projects, and employee_projects.`,
      };
    }
    if (errMsg.includes('ambiguous column name')) {
      return {
        misconceptionType: 'ambiguous_join_column',
        misconception: 'Unqualified shared column name used across joined tables',
        explanation:
          'When joining multiple tables (or a Self JOIN) that share a column name like `id` or `name`, qualify every shared column with its table alias such as `e.id` or `d.name`.',
      };
    }
    if (errMsg.includes('union') || errMsg.includes('same number of result columns')) {
      return {
        misconceptionType: 'set_operation_column_mismatch',
        misconception: 'UNION branches return different numbers of columns',
        explanation:
          'Every SELECT statement combined with UNION or UNION ALL must return the exact same number of columns in compatible positions.',
      };
    }
    return {
      misconceptionType: 'sql_syntax_error',
      misconception: 'SQL clause structure or syntax order is invalid',
      explanation: `Your SQL query failed to parse or execute: ${evaluation.executionError}. Check clause order (WITH -> SELECT -> FROM -> JOIN -> WHERE -> GROUP BY -> HAVING -> ORDER BY -> LIMIT) and punctuation.`,
    };
  }

  // 5. Column count or alias mismatch
  if (evaluation.errorType === 'column_count_mismatch') {
    return {
      misconceptionType: 'wrong_projection_columns',
      misconception: 'Selected column count does not match the prompt specification',
      explanation: `The question expects ${evaluation.expectedColumns.length} column(s) (${evaluation.expectedColumns.join(', ')}), whereas your query returned ${evaluation.actualColumns.length}. Adjust your SELECT list to match only the requested columns.`,
    };
  }

  if (evaluation.errorType === 'column_name_mismatch') {
    return {
      misconceptionType: 'missing_or_wrong_alias',
      misconception: 'Column names or AS aliases do not match expected output labels',
      explanation: `Your query selected columns named [${evaluation.actualColumns.join(', ')}], but the prompt requires [${evaluation.expectedColumns.join(', ')}]. Use \`AS alias_name\` to name computed or joined columns accurately.`,
    };
  }

  // 6. Wrong sort order
  if (evaluation.errorType === 'wrong_order') {
    return {
      misconceptionType: 'incorrect_sort_direction',
      misconception: 'Rows match, but ORDER BY sorting direction or tie-breaker is wrong',
      explanation:
        'Your query returned the exact right rows, but in the wrong order. Remember that ORDER BY defaults to ascending (ASC); add DESC when highest or latest values should come first.',
    };
  }

  // 7. Concept-specific misconception heuristics across all 13 modules
  if (concept === 'select' && !upperSql.includes('DISTINCT') && evaluation.extraRowCount > 0) {
    return {
      misconceptionType: 'incorrect_distinct',
      misconception: 'Student omitted DISTINCT when unique values were requested',
      explanation:
        'Your query returned duplicate values (`extra` rows compared to expected). When unique values are requested, add `DISTINCT` right after `SELECT`.',
    };
  }

  if (concept === 'aggregate') {
    if (/COUNT\s*\(\s*\*\s*\)/i.test(studentQuery || '') && /COUNT\s*\(\s*[a-z_]+\s*\)/i.test(question.expectedSql)) {
      return {
        misconceptionType: 'incorrect_aggregate_function',
        misconception: 'Student used COUNT(*) instead of COUNT(column) where NULLs must be skipped',
        explanation:
          '`COUNT(*)` counts every row including NULLs, whereas `COUNT(column_name)` counts only rows where that column is not NULL.',
      };
    }
    return {
      misconceptionType: 'incorrect_aggregate_function',
      misconception: 'Aggregate calculation or row filter does not match target scope',
      explanation:
        'Check whether the prompt asks for COUNT, SUM, AVG, MIN, or MAX, whether rounding with ROUND(..., 2) is needed, and whether a WHERE filter should run before aggregating.',
    };
  }

  if (concept === 'leftjoin') {
    if (!upperSql.includes('LEFT') && (upperSql.includes('INNER JOIN') || upperSql.includes('JOIN'))) {
      return {
        misconceptionType: 'inner_instead_of_left_join',
        misconception: 'Student used INNER JOIN instead of LEFT JOIN, dropping unmatched rows',
        explanation:
          'You used an INNER JOIN, which drops rows that have no matching record in the right table. A LEFT JOIN preserves every row from the left table and fills unmatched columns with NULL.',
      };
    }
    if (/COUNT\s*\(\s*\*\s*\)/i.test(studentQuery || '') && /COUNT\s*\(\s*[a-z_]+\.[a-z_]+\s*\)/i.test(question.expectedSql)) {
      return {
        misconceptionType: 'count_star_with_left_join',
        misconception: 'Student used COUNT(*) with LEFT JOIN, counting unmatched rows as 1 instead of 0',
        explanation:
          'In a LEFT JOIN, `COUNT(*)` counts unmatched rows as 1 instead of 0 because the left-table row still exists. Count a non-null column from the right table (such as `COUNT(ep.project_id)`) so unmatched rows count as 0.',
      };
    }
    return {
      misconceptionType: 'left_join_filter_misplacement',
      misconception: 'LEFT JOIN filter or ON condition excluded unmatched rows unintentionally',
      explanation:
        'Check how you joined and filtered unmatched rows. When finding rows with no match in a LEFT JOIN, keep the join condition in `ON` and check `right_table.id IS NULL` in `WHERE`.',
    };
  }

  if (concept === 'innerjoin') {
    if (!upperSql.includes('JOIN')) {
      return {
        misconceptionType: 'missing_join_condition',
        misconception: 'Student did not join the related tables needed for the query',
        explanation:
          'This task requires combining columns across multiple tables using `INNER JOIN ... ON` matching primary and foreign keys.',
      };
    }
    return {
      misconceptionType: 'incorrect_join_condition',
      misconception: 'JOIN condition ON keys or WHERE filter does not match table relationship',
      explanation:
        'Verify that your `ON` clause links the matching foreign key to the primary key (for example `e.department_id = d.id`) and that any row filter is placed in `WHERE`.',
    };
  }

  if (concept === 'groupby') {
    if (!upperSql.includes('GROUP BY')) {
      return {
        misconceptionType: 'missing_group_by',
        misconception: 'Student is not grouping rows before aggregation',
        explanation:
          'To compute aggregates per category rather than a single overall total, add a `GROUP BY` clause listing the grouping column(s).',
      };
    }
    if (!upperSql.includes('HAVING') && /HAVING/i.test(question.expectedSql)) {
      return {
        misconceptionType: 'confusing_where_and_having',
        misconception: 'Student missed HAVING clause to filter aggregated groups',
        explanation:
          'Your query grouped rows, but did not filter the resulting groups. Use `HAVING` after `GROUP BY` to keep only groups matching the aggregate condition.',
      };
    }
    return {
      misconceptionType: 'grouping_or_having_mismatch',
      misconception: 'GROUP BY columns or HAVING threshold does not match requirement',
      explanation:
        'Review which rows are filtered in `WHERE` (before grouping), which columns appear in `GROUP BY`, and what aggregate condition is checked in `HAVING`.',
    };
  }

  if (concept === 'orderby' && /LIMIT/i.test(question.expectedSql) && !upperSql.includes('LIMIT')) {
    return {
      misconceptionType: 'missing_limit_clause',
      misconception: 'Student omitted LIMIT when top-N rows were requested',
      explanation:
        'You returned more rows than requested. Combine `ORDER BY` with `LIMIT N` at the end of the query to keep only the top N rows.',
    };
  }

  if (concept === 'where') {
    return {
      misconceptionType: 'incorrect_where_condition',
      misconception: 'WHERE predicate filtered too many or too few rows',
      explanation:
        evaluation.errorType === 'empty_result'
          ? 'Your WHERE condition matched 0 rows. Check string casing (SQLite string comparisons are case-sensitive), operator direction (`>` vs `>=`), and `AND`/`OR` parentheses.'
          : 'Your WHERE filter did not select the exact target rows. Check boundary operators (`>` vs `>=`), `IN (...)` values, and parentheses around `AND`/`OR`.',
    };
  }

  if (concept === 'subqueries') {
    if (upperSql.includes('NOT IN') && !upperSql.includes('IS NOT NULL')) {
      return {
        misconceptionType: 'incorrect_subquery_logic',
        misconception: 'NOT IN subquery may be affected by NULL values or missing filter',
        explanation:
          'In SQL, if a `NOT IN (SELECT ...)` subquery returns even a single NULL, the entire condition fails to match rows. Add `WHERE col IS NOT NULL` inside the subquery.',
      };
    }
    return {
      misconceptionType: 'incorrect_subquery_logic',
      misconception: 'Nested subquery scope, operator (= vs IN), or correlation needs correction',
      explanation:
        'Verify whether the inner SELECT returns a single scalar value (`=` / `>`) or a list of values (`IN` / `NOT IN`), and ensure correlated subqueries link inner and outer aliases.',
    };
  }

  if (concept === 'case') {
    if (!upperSql.includes('ELSE') && /ELSE/i.test(question.expectedSql)) {
      return {
        misconceptionType: 'case_logic_error',
        misconception: 'CASE expression is missing an ELSE fallback or ordered conditions',
        explanation:
          'When no `WHEN` branch matches, `CASE` returns `NULL` unless you specify an `ELSE` branch. Also verify `WHEN` thresholds are ordered from strictest to broadest.',
      };
    }
    return {
      misconceptionType: 'case_logic_error',
      misconception: 'CASE WHEN thresholds, branch order, or aggregation need adjustment',
      explanation:
        'SQL evaluates `CASE WHEN` branches top-to-bottom and stops at the first true condition. Check threshold boundaries (`>=` vs `>`), branch order, and `END AS alias`.',
    };
  }

  if (concept === 'window') {
    if (!upperSql.includes('OVER')) {
      return {
        misconceptionType: 'window_partition_or_order_error',
        misconception: 'Window function is missing OVER (...) specification',
        explanation:
          'Functions like `ROW_NUMBER()`, `RANK()`, and `DENSE_RANK()` must be followed by `OVER (PARTITION BY ... ORDER BY ...)`.',
      };
    }
    if (!upperSql.includes('PARTITION BY') && /PARTITION BY/i.test(question.expectedSql)) {
      return {
        misconceptionType: 'window_partition_or_order_error',
        misconception: 'Window OVER clause is missing PARTITION BY grouping',
        explanation:
          'Without `PARTITION BY`, the window function ranks across the entire table instead of restarting inside each group (such as each `department_id`).',
      };
    }
    return {
      misconceptionType: 'window_partition_or_order_error',
      misconception: 'Window ranking function choice (ROW_NUMBER vs RANK vs DENSE_RANK) or OVER order mismatch',
      explanation:
        'Check whether the prompt asks for `ROW_NUMBER()`, `RANK()`, or `DENSE_RANK()`, and verify the `PARTITION BY` and `ORDER BY` inside `OVER (...)`.',
    };
  }

  if (concept === 'cte') {
    return {
      misconceptionType: 'cte_syntax_or_scope_error',
      misconception: 'CTE definition, join, or recursive anchor/step condition needs correction',
      explanation:
        'Check that your `WITH cte_name AS (...)` block defines the exact columns expected by the outer SELECT, separates multiple CTEs with a comma, and filters correctly.',
    };
  }

  if (concept === 'advanced') {
    if (upperSql.includes('UNION') && !upperSql.includes('UNION ALL') && /UNION ALL/i.test(question.expectedSql)) {
      return {
        misconceptionType: 'set_operation_mismatch',
        misconception: 'Student used UNION (deduplicating rows) instead of UNION ALL',
        explanation:
          '`UNION` removes duplicate rows, whereas `UNION ALL` preserves every row from both queries.',
      };
    }
    return {
      misconceptionType: 'advanced_join_or_set_mismatch',
      misconception: 'Set operation (UNION/UNION ALL) or Self/CROSS JOIN structure does not match prompt',
      explanation:
        'Verify that Self JOINs alias the two table copies differently (`e` and `m`) and link keys cleanly (`e.manager_id = m.id`), or that `UNION` branches align columns.',
    };
  }

  if (concept === 'dbfundamentals') {
    return {
      misconceptionType: 'key_or_constraint_misunderstanding',
      misconception: 'Primary key, foreign key, or normalized junction table logic needs review',
      explanation:
        'Review how Primary Keys uniquely identify rows, how nullable Foreign Keys behave under `LEFT JOIN` vs `INNER JOIN`, and how junction tables normalize many-to-many links.',
    };
  }

  // Generic concept fallback
  const conceptMeta = getConceptById(concept);
  return {
    misconceptionType: `${concept}_logic_mismatch`,
    misconception: `Query logic for ${conceptMeta ? conceptMeta.name : concept} produced a different result`,
    explanation: `Your query ran without syntax errors, but its result differed from expected (${evaluation.summary}). Review how ${conceptMeta ? conceptMeta.name : concept} applies to this problem.`,
  };
}

/**
 * Generates deterministic misconception analysis, 3 progressive hints,
 * an independent teaching example, and a targeted next exercise.
 */
function analyzeDeterministically({ question, studentQuery, evaluation }) {
  const detected = detectMisconceptionPattern(question, studentQuery, evaluation);
  const conceptMeta = getConceptById(question.concept);
  const conceptLabel = conceptMeta ? conceptMeta.name : question.concept;

  // Build 3 progressive hints (conceptual -> specific clue -> partial SQL structure, never full answer)
  const questionHints = Array.isArray(question.hints) ? question.hints : [];
  const hint1 =
    questionHints[0] || `Focus on the ${conceptLabel} requirement in the prompt.`;
  const hint2 =
    questionHints[1] || detected.explanation;
  const hint3 =
    questionHints[2] ||
    `Compare your output (${evaluation.actualRowCount} row(s), columns: [${evaluation.actualColumns.join(', ') || 'none'}]) with the expected columns [${evaluation.expectedColumns.join(', ')}].`;

  const hints = [hint1, hint2, hint3];

  // Independent teaching example (never the exercise answer)
  const rawExample = getTeachingExampleForConcept(question.concept);
  const example = rawExample
    ? {
        id: rawExample.id,
        title: rawExample.title,
        datasetName: rawExample.datasetName,
        question: rawExample.question,
        query: rawExample.query,
        explanation: rawExample.explanation,
        expectedOutput: rawExample.expectedOutput,
      }
    : null;

  // Suggest targeted follow-up practice in the same concept (easier or sibling exercise)
  const siblings = getQuestionsByConcept(question.concept).filter((q) => q.id !== question.id);
  const easierOrSibling =
    siblings.find((q) => q.difficulty < question.difficulty) ||
    siblings[0] ||
    null;

  return {
    source: 'deterministic',
    concept: conceptLabel,
    conceptId: question.concept,
    misconception: detected.misconception,
    misconceptionType: detected.misconceptionType,
    summary: evaluation.summary,
    explanation: detected.explanation,
    hint1,
    hint2,
    hint3,
    hints,
    example,
    nextExercise: easierOrSibling ? easierOrSibling.title : null,
    recommendedConcept: question.concept,
    recommendedConceptName: conceptLabel,
    recommendedPractice: easierOrSibling
      ? {
          exerciseId: easierOrSibling.id,
          title: easierOrSibling.title,
          difficulty: easierOrSibling.difficulty,
        }
      : null,
  };
}

module.exports = {
  analyzeDeterministically,
  detectMisconceptionPattern,
};
