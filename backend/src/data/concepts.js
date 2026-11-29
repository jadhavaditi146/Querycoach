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
