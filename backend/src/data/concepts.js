/**
 * SQL concept definitions used throughout QueryCoach.
 * Each concept has an id, name, description, and difficulty progression.
 */

const concepts = [
  {
    id: 'select',
    name: 'SELECT and DISTINCT',
    description: 'Retrieving data from tables, selecting specific columns, and eliminating duplicate rows using DISTINCT.',
    order: 1,
    prerequisites: [],
    skills: [
      'Select all columns with *',
      'Select specific columns',
      'Use column aliases with AS',
      'Eliminate duplicates with DISTINCT',
    ],
  },
  {
    id: 'where',
    name: 'WHERE and Filtering',
    description: 'Filtering rows using WHERE clause with comparison operators, LIKE, IN, BETWEEN, IS NULL, and logical operators.',
    order: 2,
    prerequisites: ['select'],
    skills: [
      'Filter with comparison operators (=, !=, <, >, <=, >=)',
      'Pattern matching with LIKE and wildcards',
      'Filter with IN for multiple values',
      'Range filtering with BETWEEN',
      'NULL checking with IS NULL / IS NOT NULL',
      'Combine conditions with AND, OR, NOT',
    ],
  },
  {
    id: 'orderby',
    name: 'ORDER BY and LIMIT',
    description: 'Sorting query results using ORDER BY (ASC/DESC) and limiting the number of returned rows with LIMIT.',
    order: 3,
    prerequisites: ['select'],
    skills: [
      'Sort ascending (ASC) and descending (DESC)',
      'Sort by multiple columns',
      'Limit result count with LIMIT',
      'Skip rows with OFFSET',
    ],
  },
  {
    id: 'aggregate',
    name: 'Aggregate Functions',
    description: 'Using aggregate functions like COUNT, SUM, AVG, MIN, and MAX to compute summary statistics.',
    order: 4,
    prerequisites: ['select', 'where'],
    skills: [
      'Count rows with COUNT(*) and COUNT(column)',
      'Sum values with SUM',
      'Calculate averages with AVG',
      'Find extremes with MIN and MAX',
      'Use ROUND for precision',
    ],
  },
  {
    id: 'groupby',
    name: 'GROUP BY and HAVING',
    description: 'Grouping rows by column values and filtering groups with HAVING clause.',
    order: 5,
    prerequisites: ['aggregate'],
    skills: [
      'Group rows with GROUP BY',
      'Group by multiple columns',
      'Filter groups with HAVING',
      'Combine WHERE and HAVING',
    ],
  },
  {
    id: 'innerjoin',
    name: 'INNER JOIN',
    description: 'Combining rows from two or more tables based on matching column values using INNER JOIN.',
    order: 6,
    prerequisites: ['select', 'where'],
    skills: [
      'Join two tables with INNER JOIN',
      'Use table aliases',
      'Join on foreign key relationships',
      'Join multiple tables',
    ],
  },
  {
    id: 'leftjoin',
    name: 'LEFT JOIN',
    description: 'Combining rows from two tables, keeping all rows from the left table even when there is no match in the right table.',
    order: 7,
    prerequisites: ['innerjoin'],
    skills: [
      'Use LEFT JOIN to include unmatched rows',
      'Identify NULL values from unmatched joins',
      'Find records with no matches using LEFT JOIN + WHERE IS NULL',
      'Combine LEFT JOIN with aggregates',
    ],
  },
  {
    id: 'subqueries',
    name: 'Subqueries',
    description: 'Writing nested SELECT queries inside WHERE and FROM clauses, including single-row scalar and multi-row IN/NOT IN subqueries.',
    order: 8,
    prerequisites: ['where', 'aggregate'],
    skills: [
      'Single-row scalar subqueries with comparison operators',
      'Multiple-row subqueries using IN and NOT IN',
      'Nested SELECT statements for dynamic thresholds',
      'Derived tables (subqueries in FROM)',
    ],
  },
  {
    id: 'case',
    name: 'CASE Statements',
    description: 'Adding conditional IF/THEN logic inside SQL queries using CASE WHEN, multiple conditions, ELSE, and END.',
    order: 9,
    prerequisites: ['select', 'where'],
    skills: [
      'Categorize rows with CASE WHEN ... THEN ... END',
      'Handle multiple ordered conditions cleanly',
      'Provide fallback values with ELSE',
      'Combine CASE with aggregate functions (conditional counting)',
    ],
  },
  {
    id: 'window',
    name: 'Window Functions',
    description: 'Computing rankings and row-level analytics across partitions without collapsing rows using OVER, PARTITION BY, ROW_NUMBER, RANK, and DENSE_RANK.',
    order: 10,
    prerequisites: ['orderby', 'groupby'],
    skills: [
      'Understand OVER() vs GROUP BY',
      'Assign unique sequential numbers with ROW_NUMBER()',
      'Compare RANK() vs DENSE_RANK() on tied values',
      'Partition rankings per group with PARTITION BY',
    ],
  },
  {
    id: 'cte',
    name: 'CTEs (WITH Clause)',
    description: 'Structuring complex SQL cleanly using Common Table Expressions (WITH), chaining multiple CTEs, and introducing recursive CTEs.',
    order: 11,
    prerequisites: ['groupby', 'subqueries'],
    skills: [
      'Define readable temporary result sets with WITH',
      'Chain multiple comma-separated CTEs',
      'Filter or join CTE results in the main query',
      'Build sequential hierarchies/ranges with WITH RECURSIVE',
    ],
  },
  {
    id: 'advanced',
    name: 'Advanced SQL',
    description: 'Combining query sets vertically with UNION / UNION ALL and comparing rows within or across tables using Self JOIN and CROSS JOIN.',
    order: 12,
    prerequisites: ['innerjoin', 'leftjoin'],
    skills: [
      'Combine distinct result sets with UNION',
      'Preserve all combined rows with UNION ALL',
      'Compare rows within the same table using Self JOIN',
      'Generate Cartesian combinations with CROSS JOIN',
    ],
  },
  {
    id: 'dbfundamentals',
    name: 'Database Fundamentals',
    description: 'Understanding primary keys, foreign keys, constraints, indexes, and relational normalization in practice.',
    order: 13,
    prerequisites: ['select', 'innerjoin'],
    skills: [
      'Identify primary keys & unique constraints',
      'Trace foreign key relationships and orphan checks',
      'Query normalized many-to-many junction tables',
      'Understand index-backed lookups and schema constraints',
    ],
  },
];

/**
 * Returns a concept definition by its id.
 */
function getConceptById(conceptId) {
  return concepts.find((c) => c.id === conceptId) || null;
}

/**
 * Returns all concept IDs.
 */
function getAllConceptIds() {
  return concepts.map((c) => c.id);
}

module.exports = { concepts, getConceptById, getAllConceptIds };
