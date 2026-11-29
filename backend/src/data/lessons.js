/**
 * Structured SQL Lesson Content mapped to concepts.js and the employee sample database.
 */

const lessonContentByConcept = {
  select: {
    summary: 'Learn how to choose specific columns, create readable aliases with AS, and remove duplicate values with DISTINCT.',
    keySyntax: 'SELECT DISTINCT column1, column2 AS alias_name\nFROM table_name;',
    exampleTitle: 'Find unique department locations',
    exampleSql: 'SELECT DISTINCT location AS office_city\nFROM departments;',
    commonPitfalls: [
      'Using SELECT * in production or analytical queries when only specific columns are requested.',
      'Forgetting DISTINCT when asked for unique/distinct values.',
      'Placing DISTINCT on a single column inside parentheses — DISTINCT applies to the entire SELECT row.',
    ],
  },
  where: {
    summary: 'Filter rows precisely using comparison operators, IN, BETWEEN, LIKE, logical AND/OR parentheses, and IS NULL.',
    keySyntax: 'SELECT col1, col2\nFROM table_name\nWHERE condition1 AND (condition2 OR condition3);',
    exampleTitle: 'Find employees without a department',
    exampleSql: 'SELECT first_name, last_name, job_title\nFROM employees\nWHERE department_id IS NULL;',
    commonPitfalls: [
      'Writing `= NULL` or `!= NULL` instead of `IS NULL` or `IS NOT NULL`.',
      'Mixing AND and OR without parentheses (AND binds tighter than OR).',
      'Forgetting single quotes around string literals such as `status = \'active\'`.',
    ],
  },
  orderby: {
    summary: 'Sort query results ascending or descending across one or more columns, and return top-N subsets using LIMIT.',
    keySyntax: 'SELECT col1, col2\nFROM table_name\nORDER BY col2 DESC\nLIMIT 5;',
    exampleTitle: 'Top 5 highest-paid employees',
    exampleSql: 'SELECT first_name, last_name, salary\nFROM employees\nORDER BY salary DESC\nLIMIT 5;',
    commonPitfalls: [
      'Omitting DESC when highest/latest values are required (ORDER BY defaults to ASC).',
      'Applying LIMIT without ORDER BY, which returns an arbitrary subset of rows.',
      'Putting ORDER BY before WHERE (WHERE always comes before ORDER BY).',
    ],
  },
  aggregate: {
    summary: 'Summarize rows into single values using COUNT, SUM, AVG, MIN, MAX, and ROUND, while understanding how NULLs behave.',
    keySyntax: 'SELECT COUNT(*) AS total_rows, ROUND(AVG(salary), 2) AS avg_salary\nFROM employees;',
    exampleTitle: 'Compare COUNT(*) vs COUNT(department_id)',
    exampleSql: 'SELECT COUNT(*) AS all_employees, COUNT(department_id) AS assigned_employees\nFROM employees;',
    commonPitfalls: [
      'Using COUNT(*) when you want to ignore NULL values — COUNT(column) skips NULLs while COUNT(*) counts every row.',
      'Forgetting `AS alias_name` on computed aggregates.',
      'Attempting to put an aggregate function inside a WHERE clause.',
    ],
  },
  groupby: {
    summary: 'Bucket rows into groups with GROUP BY and filter whole groups after aggregation using HAVING.',
    keySyntax: 'SELECT group_col, COUNT(*) AS cnt\nFROM table_name\nWHERE row_filter\nGROUP BY group_col\nHAVING COUNT(*) >= 5;',
    exampleTitle: 'Departments with 6 or more employees',
    exampleSql: 'SELECT department_id, COUNT(*) AS employee_count\nFROM employees\nWHERE department_id IS NOT NULL\nGROUP BY department_id\nHAVING COUNT(*) >= 6;',
    commonPitfalls: [
      'Filtering aggregate results with WHERE instead of HAVING.',
      'Selecting non-aggregated columns that are missing from GROUP BY.',
      'Filtering individual rows in HAVING instead of WHERE (WHERE filters before grouping, HAVING filters after).',
    ],
  },
  innerjoin: {
    summary: 'Combine related rows across tables using matching foreign and primary keys via INNER JOIN.',
    keySyntax: 'SELECT a.col, b.col\nFROM table_a a\nINNER JOIN table_b b ON a.b_id = b.id;',
    exampleTitle: 'Employees with their department name',
    exampleSql: 'SELECT e.first_name, e.last_name, d.name AS department_name\nFROM employees e\nINNER JOIN departments d ON e.department_id = d.id;',
    commonPitfalls: [
      'Referencing ambiguous column names like `name` or `id` without table aliases (`e.id`, `d.name`).',
      'Forgetting the ON join condition, causing an unintended Cartesian cross join.',
      'Using INNER JOIN when unmatched left-table rows should still be preserved.',
    ],
  },
  leftjoin: {
    summary: 'Preserve every row from the left table even when no match exists in the right table, and detect unmatched records with IS NULL.',
    keySyntax: 'SELECT a.col, b.col\nFROM table_a a\nLEFT JOIN table_b b ON a.b_id = b.id\nWHERE b.id IS NULL;',
    exampleTitle: 'All employees including those with no department',
    exampleSql: 'SELECT e.first_name, e.last_name, d.name AS department_name\nFROM employees e\nLEFT JOIN departments d ON e.department_id = d.id;',
    commonPitfalls: [
      'Filtering right-table columns in WHERE (e.g., `WHERE d.location = "NY"`), which silently converts a LEFT JOIN into an INNER JOIN.',
      'Using `COUNT(*)` instead of `COUNT(right_table.col)` when counting matches per left row — `COUNT(*)` counts unmatched rows as 1 instead of 0.',
      'Using INNER JOIN when the goal is to find records with zero matches.',
    ],
  },
};

module.exports = { lessonContentByConcept };
