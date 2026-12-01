/**
 * Structured SQL Lesson Content mapped to concepts.js.
 * Independent teaching examples are sourced from teachingExamples.js
 * so lessons never duplicate or spoil exercise solutions.
 */

const { getTeachingExampleForConcept } = require('./teachingExamples');

const rawLessonsByConcept = {
  select: {
    summary: 'Learn how to choose specific columns, create readable aliases with AS, and remove duplicate values with DISTINCT.',
    keySyntax: 'SELECT DISTINCT column1, column2 AS alias_name\nFROM table_name;',
    commonPitfalls: [
      'Using SELECT * in production or analytical queries when only specific columns are requested.',
      'Forgetting DISTINCT when asked for unique/distinct values.',
      'Placing DISTINCT on a single column inside parentheses — DISTINCT applies to the entire SELECT row.',
    ],
  },
  where: {
    summary: 'Filter rows precisely using comparison operators, IN, BETWEEN, LIKE, logical AND/OR parentheses, and IS NULL.',
    keySyntax: 'SELECT col1, col2\nFROM table_name\nWHERE condition1 AND (condition2 OR condition3);',
    commonPitfalls: [
      'Writing `= NULL` or `!= NULL` instead of `IS NULL` or `IS NOT NULL`.',
      'Mixing AND and OR without parentheses (AND binds tighter than OR).',
      'Forgetting single quotes around string literals such as `status = \'active\'`.',
    ],
  },
  orderby: {
    summary: 'Sort query results ascending or descending across one or more columns, and return top-N subsets using LIMIT.',
    keySyntax: 'SELECT col1, col2\nFROM table_name\nORDER BY col2 DESC\nLIMIT 5;',
    commonPitfalls: [
      'Omitting DESC when highest/latest values are required (ORDER BY defaults to ASC).',
      'Applying LIMIT without ORDER BY, which returns an arbitrary subset of rows.',
      'Putting ORDER BY before WHERE (WHERE always comes before ORDER BY).',
    ],
  },
  aggregate: {
    summary: 'Summarize rows into single values using COUNT, SUM, AVG, MIN, MAX, and ROUND, while understanding how NULLs behave.',
    keySyntax: 'SELECT COUNT(*) AS total_rows, ROUND(AVG(salary), 2) AS avg_salary\nFROM table_name;',
    commonPitfalls: [
      'Using COUNT(*) when you want to ignore NULL values — COUNT(column) skips NULLs while COUNT(*) counts every row.',
      'Forgetting `AS alias_name` on computed aggregates.',
      'Attempting to put an aggregate function inside a WHERE clause.',
    ],
  },
  groupby: {
    summary: 'Bucket rows into groups with GROUP BY and filter whole groups after aggregation using HAVING.',
    keySyntax: 'SELECT group_col, COUNT(*) AS cnt\nFROM table_name\nWHERE row_filter\nGROUP BY group_col\nHAVING COUNT(*) >= 5;',
    commonPitfalls: [
      'Filtering aggregate results with WHERE instead of HAVING.',
      'Selecting non-aggregated columns that are missing from GROUP BY.',
      'Filtering individual rows in HAVING instead of WHERE (WHERE filters before grouping, HAVING filters after).',
    ],
  },
  innerjoin: {
    summary: 'Combine related rows across tables using matching foreign and primary keys via INNER JOIN.',
    keySyntax: 'SELECT a.col, b.col\nFROM table_a a\nINNER JOIN table_b b ON a.b_id = b.id;',
    commonPitfalls: [
      'Referencing ambiguous column names like `name` or `id` without table aliases (`e.id`, `d.name`).',
      'Forgetting the ON join condition, causing an unintended Cartesian cross join.',
      'Using INNER JOIN when unmatched left-table rows should still be preserved.',
    ],
  },
  leftjoin: {
    summary: 'Preserve every row from the left table even when no match exists in the right table, and detect unmatched records with IS NULL.',
    keySyntax: 'SELECT a.col, b.col\nFROM table_a a\nLEFT JOIN table_b b ON a.b_id = b.id\nWHERE b.id IS NULL;',
    commonPitfalls: [
      'Filtering right-table columns in WHERE (e.g., `WHERE d.location = "NY"`), which silently converts a LEFT JOIN into an INNER JOIN.',
      'Using `COUNT(*)` instead of `COUNT(right_table.col)` when counting matches per left row — `COUNT(*)` counts unmatched rows as 1 instead of 0.',
      'Using INNER JOIN when the goal is to find records with zero matches.',
    ],
  },
  subqueries: {
    summary: 'Nest one SELECT statement inside another to compute dynamic thresholds, filter by sub-lists with IN / NOT IN, or build derived tables.',
    keySyntax: 'SELECT col1, col2\nFROM table_name\nWHERE col2 > (SELECT AVG(col2) FROM table_name);',
    commonPitfalls: [
      'Using `=` instead of `IN` when an inner subquery returns multiple rows.',
      'Forgetting NULL hazards in `NOT IN (SELECT ...)` — filter out NULLs inside the subquery or prefer `NOT EXISTS` / `LEFT JOIN`.',
      'Returning multiple columns from a scalar subquery used in a single-value comparison.',
    ],
  },
  case: {
    summary: 'Write conditional expressions directly inside SELECT, ORDER BY, or aggregate functions using CASE WHEN ... THEN ... ELSE ... END.',
    keySyntax: 'SELECT col,\n       CASE\n         WHEN metric >= 100 THEN \'High\'\n         WHEN metric >= 50 THEN \'Medium\'\n         ELSE \'Low\'\n       END AS tier\nFROM table_name;',
    commonPitfalls: [
      'Forgetting the closing `END` keyword or `AS alias_name`.',
      'Ordering overlapping `WHEN` branches wrong (e.g., checking `>= 50` before `>= 100` so 120 stops at Medium).',
      'Omitting `ELSE` when a default fallback label is needed, which produces NULL for unmatched rows.',
    ],
  },
  window: {
    summary: 'Compute rankings and running metrics across groups using OVER (PARTITION BY ... ORDER BY ...) while keeping every input row.',
    keySyntax: 'SELECT col1, metric,\n       ROW_NUMBER() OVER (PARTITION BY group_col ORDER BY metric DESC) AS rn,\n       DENSE_RANK() OVER (PARTITION BY group_col ORDER BY metric DESC) AS drk\nFROM table_name;',
    commonPitfalls: [
      'Confusing `RANK()` (leaves gaps on ties: 1, 1, 3) with `DENSE_RANK()` (no gaps: 1, 1, 2) and `ROW_NUMBER()` (unique 1, 2, 3).',
      'Forgetting `ORDER BY` inside `OVER (...)` when ranking rows.',
      'Trying to filter a window function directly inside `WHERE` — wrap it in a CTE or subquery first.',
    ],
  },
  cte: {
    summary: 'Break complex queries into named, readable steps using WITH common table expressions, multiple chained CTEs, and bounded WITH RECURSIVE sequences.',
    keySyntax: 'WITH cte_one AS (\n  SELECT ...\n), cte_two AS (\n  SELECT ... FROM cte_one\n)\nSELECT * FROM cte_two;',
    commonPitfalls: [
      'Repeating the `WITH` keyword before the second CTE instead of separating CTEs with a comma (`, cte_two AS (...)`).',
      'Trying to reference a CTE from a completely separate SQL statement — CTE scope ends after its single query.',
      'Forgetting a termination `WHERE` condition in a `WITH RECURSIVE` query.',
    ],
  },
  advanced: {
    summary: 'Merge compatible result sets vertically using UNION / UNION ALL, compare rows within the same table via Self JOIN, and pair combinations with CROSS JOIN.',
    keySyntax: 'SELECT a.name AS item, b.name AS related\nFROM items a\nINNER JOIN items b ON a.parent_id = b.id;',
    commonPitfalls: [
      'Mismatching the number or order of columns across `UNION` branches.',
      'Using `UNION` instead of `UNION ALL` when duplicates should be preserved (or vice versa).',
      'Forgetting table aliases on a Self JOIN (`employees e INNER JOIN employees m`), causing ambiguous column errors.',
    ],
  },
  dbfundamentals: {
    summary: 'Understand how Primary Keys, Foreign Keys, UNIQUE/CHECK constraints, Indexes, and Normalization (1NF–3NF) protect data integrity and query speed.',
    keySyntax: '-- Normalized junction table query verifying composite PK + FKs\nSELECT e.id, e.email, COUNT(ep.project_id) AS project_count\nFROM employees e\nLEFT JOIN employee_projects ep ON e.id = ep.employee_id\nGROUP BY e.id, e.email;',
    commonPitfalls: [
      'Storing comma-separated IDs in a single column instead of normalizing a many-to-many relationship into a junction table.',
      'Assuming foreign key columns can never be NULL — optional relationships allow NULL foreign keys unless constrained `NOT NULL`.',
      'Repeating entity attributes across multiple tables, creating update anomalies instead of joining on primary/foreign keys.',
    ],
  },
};

const lessonContentByConcept = Object.fromEntries(
  Object.entries(rawLessonsByConcept).map(([conceptId, content]) => {
    const teachingExample = getTeachingExampleForConcept(conceptId);
    return [
      conceptId,
      {
        ...content,
        exampleTitle: teachingExample?.title || '',
        exampleQuestion: teachingExample?.question || '',
        exampleSql: teachingExample?.query || '',
        exampleExplanation: teachingExample?.explanation || '',
        exampleExpectedOutput: teachingExample?.expectedOutput || [],
        exampleDataset: teachingExample?.datasetName || '',
        teachingExample,
      },
    ];
  })
);

module.exports = { lessonContentByConcept };
