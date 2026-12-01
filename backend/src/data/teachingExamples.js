/**
 * Independent Teaching Examples for QueryCoach.
 *
 * IMPORTANT:
 *   These examples live separately from exercises/questions (`questions.js`).
 *   They ALWAYS teach the same SQL concept using an independent domain/dataset
 *   (e.g., e-commerce `customers`/`orders`/`products` or university `students`/`enrollments`)
 *   and NEVER duplicate or reveal any exercise's expectedSql solution.
 */

const teachingExamplesByConcept = {
  select: {
    id: 'ex-select',
    concept: 'select',
    conceptName: 'SELECT and DISTINCT',
    datasetName: 'Online Bookstore (products)',
    title: 'Unique Book Categories',
    question: 'List each unique product category sold in the `products` catalog without duplicates.',
    query: 'SELECT DISTINCT category AS book_genre\nFROM products;',
    explanation:
      'DISTINCT removes repeated values across the selected columns so each category appears once, while AS renames the output column cleanly.',
    expectedOutput: [
      { book_genre: 'Fiction' },
      { book_genre: 'Science' },
      { book_genre: 'History' },
      { book_genre: 'Technology' },
    ],
  },

  where: {
    id: 'ex-where',
    concept: 'where',
    conceptName: 'WHERE and Filtering',
    datasetName: 'Customer Support (tickets)',
    title: 'Unassigned High-Priority Tickets',
    question: 'Find `ticket_id` and `subject` for high-priority tickets in `tickets` that do not yet have an assigned agent (`assigned_agent_id` is NULL).',
    query: "SELECT ticket_id, subject\nFROM tickets\nWHERE priority = 'high' AND assigned_agent_id IS NULL;",
    explanation:
      'SQL uses `IS NULL` (never `= NULL`) to match missing values, combined with `AND` to enforce both conditions on each row.',
    expectedOutput: [
      { ticket_id: 104, subject: 'Checkout payment timeout' },
      { ticket_id: 118, subject: 'Invoice PDF fails to export' },
    ],
  },

  orderby: {
    id: 'ex-orderby',
    concept: 'orderby',
    conceptName: 'ORDER BY and LIMIT',
    datasetName: 'E-Commerce Store (products)',
    title: 'Top 3 Most Reviewed Products',
    question: 'Display `product_name` and `review_count` for the 3 products with the highest number of reviews.',
    query: 'SELECT product_name, review_count\nFROM products\nORDER BY review_count DESC\nLIMIT 3;',
    explanation:
      'ORDER BY sorts descending (`DESC`) so the largest counts come first, and `LIMIT 3` keeps only the top three rows.',
    expectedOutput: [
      { product_name: 'Wireless Keyboard', review_count: 842 },
      { product_name: 'USB-C Hub', review_count: 615 },
      { product_name: 'Standing Desk Mat', review_count: 490 },
    ],
  },

  aggregate: {
    id: 'ex-aggregate',
    concept: 'aggregate',
    conceptName: 'Aggregate Functions',
    datasetName: 'Online Store (orders)',
    title: 'Order Revenue Summary',
    question: 'Calculate total orders (`order_count`), average order total (`avg_total`), and count of orders with promo codes (`promo_orders`) from `orders`.',
    query: 'SELECT COUNT(*) AS order_count,\n       ROUND(AVG(order_total), 2) AS avg_total,\n       COUNT(promo_code) AS promo_orders\nFROM orders;',
    explanation:
      '`COUNT(*)` counts every row, whereas `COUNT(promo_code)` skips NULL values and counts only orders where a promo code was used.',
    expectedOutput: [
      { order_count: 120, avg_total: 84.5, promo_orders: 38 },
    ],
  },

  groupby: {
    id: 'ex-groupby',
    concept: 'groupby',
    conceptName: 'GROUP BY and HAVING',
    datasetName: 'E-Commerce Store (orders)',
    title: 'Frequent Customers With 3+ Orders',
    question: 'Find the number of orders placed by each customer (`customer_id`) in `orders`, keeping only customers with at least 3 completed orders.',
    query: "SELECT customer_id, COUNT(*) AS order_count\nFROM orders\nWHERE status = 'completed'\nGROUP BY customer_id\nHAVING COUNT(*) >= 3;",
    explanation:
      '`WHERE` filters individual rows before grouping, `GROUP BY customer_id` collapses rows per customer, and `HAVING` filters groups after `COUNT(*)` is computed.',
    expectedOutput: [
      { customer_id: 12, order_count: 5 },
      { customer_id: 27, order_count: 4 },
      { customer_id: 41, order_count: 3 },
    ],
  },

  innerjoin: {
    id: 'ex-innerjoin',
    concept: 'innerjoin',
    conceptName: 'INNER JOIN',
    datasetName: 'E-Commerce Store (customers & orders)',
    title: 'Orders With Customer Names',
    question: 'List each `order_id`, `order_total`, and the matching `customer_name` by joining `orders` and `customers`.',
    query: 'SELECT o.order_id, c.customer_name, o.order_total\nFROM orders o\nINNER JOIN customers c ON o.customer_id = c.id;',
    explanation:
      '`INNER JOIN` pairs rows where the foreign key `o.customer_id` equals the primary key `c.id`, using aliases (`o`, `c`) for clarity.',
    expectedOutput: [
      { order_id: 5001, customer_name: 'Maya Patel', order_total: 129.99 },
      { order_id: 5002, customer_name: 'Liam OConnor', order_total: 54.0 },
    ],
  },

  leftjoin: {
    id: 'ex-leftjoin',
    concept: 'leftjoin',
    conceptName: 'LEFT JOIN',
    datasetName: 'E-Commerce Store (customers & orders)',
    title: 'Customers With Zero Orders',
    question: 'Find every customer in `customers` and their order count (`COUNT(o.order_id)`), ensuring customers who never placed an order still appear with `0`.',
    query: 'SELECT c.customer_name, COUNT(o.order_id) AS total_orders\nFROM customers c\nLEFT JOIN orders o ON c.id = o.customer_id\nGROUP BY c.id, c.customer_name;',
    explanation:
      '`LEFT JOIN` keeps every row from `customers` even when no row matches in `orders`. Counting `o.order_id` instead of `*` produces `0` for unmatched customers.',
    expectedOutput: [
      { customer_name: 'Maya Patel', total_orders: 5 },
      { customer_name: 'Noah Kim', total_orders: 0 },
    ],
  },

  subqueries: {
    id: 'ex-subqueries',
    concept: 'subqueries',
    conceptName: 'Subqueries',
    datasetName: 'Online Store (products)',
    title: 'Products Priced Above Category Average',
    question: 'Find `product_name` and `price` of products in `products` that cost more than the overall average price across all products.',
    query: 'SELECT product_name, price\nFROM products\nWHERE price > (SELECT AVG(price) FROM products);',
    explanation:
      'The inner scalar subquery `(SELECT AVG(price) FROM products)` runs first to return a single value, which the outer `WHERE` compares against each product price.',
    expectedOutput: [
      { product_name: 'Ergonomic Chair', price: 349.0 },
      { product_name: '4K Monitor', price: 429.0 },
    ],
  },

  case: {
    id: 'ex-case',
    concept: 'case',
    conceptName: 'CASE Statements',
    datasetName: 'E-Commerce Store (orders)',
    title: 'Classify Orders Into Spending Tiers',
    question: 'Label each order in `orders` as `Small`, `Medium`, or `Large` based on `order_total`.',
    query: "SELECT order_id,\n       order_total,\n       CASE\n         WHEN order_total >= 200 THEN 'Large'\n         WHEN order_total >= 75 THEN 'Medium'\n         ELSE 'Small'\n       END AS order_tier\nFROM orders;",
    explanation:
      '`CASE` evaluates conditions top-to-bottom and stops at the first matching `WHEN`, falling back to `ELSE` when no condition matches.',
    expectedOutput: [
      { order_id: 5001, order_total: 245.0, order_tier: 'Large' },
      { order_id: 5002, order_total: 92.5, order_tier: 'Medium' },
      { order_id: 5003, order_total: 24.0, order_tier: 'Small' },
    ],
  },

  window: {
    id: 'ex-window',
    concept: 'window',
    conceptName: 'Window Functions',
    datasetName: 'University Portal (exam_scores)',
    title: 'Rank Students Within Each Course',
    question: 'Assign a rank within each `course_code` ordered by `score` descending without collapsing rows.',
    query: 'SELECT student_name,\n       course_code,\n       score,\n       DENSE_RANK() OVER (PARTITION BY course_code ORDER BY score DESC) AS course_rank\nFROM exam_scores;',
    explanation:
      '`PARTITION BY course_code` creates independent ranking windows per course, while `OVER (...)` keeps every student row intact unlike `GROUP BY`.',
    expectedOutput: [
      { student_name: 'Anya', course_code: 'CS101', score: 98, course_rank: 1 },
      { student_name: 'Ben', course_code: 'CS101', score: 92, course_rank: 2 },
      { student_name: 'Chloe', course_code: 'MATH201', score: 95, course_rank: 1 },
    ],
  },

  cte: {
    id: 'ex-cte',
    concept: 'cte',
    conceptName: 'CTEs (WITH Clause)',
    datasetName: 'E-Commerce Store (orders & customers)',
    title: 'High-Value Customers Using a CTE',
    question: 'Use a `WITH` CTE to summarize total spending per customer, then filter for VIP customers spending over `$500`.',
    query: 'WITH customer_totals AS (\n  SELECT customer_id, SUM(order_total) AS total_spent\n  FROM orders\n  GROUP BY customer_id\n)\nSELECT c.customer_name, ct.total_spent\nFROM customer_totals ct\nINNER JOIN customers c ON ct.customer_id = c.id\nWHERE ct.total_spent > 500;',
    explanation:
      'A Common Table Expression (`WITH ... AS`) gives a readable temporary name to an intermediate query result so the outer `SELECT` stays clean and modular.',
    expectedOutput: [
      { customer_name: 'Maya Patel', total_spent: 785.5 },
      { customer_name: 'Lucas Vance', total_spent: 612.0 },
    ],
  },

  advanced: {
    id: 'ex-advanced',
    concept: 'advanced',
    conceptName: 'Advanced SQL (Set Ops & Joins)',
    datasetName: 'Marketplace (vendors & buyers)',
    title: 'Combined Active Directory with UNION',
    question: 'Produce a deduplicated directory of all city names appearing in either `vendors` or `buyers`.',
    query: 'SELECT city FROM vendors\nUNION\nSELECT city FROM buyers;',
    explanation:
      '`UNION` stacks two compatible SELECT results vertically and removes duplicates (`UNION ALL` keeps duplicates and runs faster when deduplication is unnecessary).',
    expectedOutput: [
      { city: 'Austin' },
      { city: 'Seattle' },
      { city: 'Denver' },
    ],
  },

  dbfundamentals: {
    id: 'ex-dbfundamentals',
    concept: 'dbfundamentals',
    conceptName: 'Database Fundamentals',
    datasetName: 'University Enrollment Schema (students & enrollments)',
    title: 'Verify Foreign Key Referential Integrity',
    question: 'Inspect how primary keys (`students.id`), foreign keys (`enrollments.student_id`), and composite keys keep many-to-many relationships consistent.',
    query: 'SELECT s.student_id, s.full_name, COUNT(e.course_id) AS enrolled_courses\nFROM students s\nLEFT JOIN enrollments e ON s.student_id = e.student_id\nGROUP BY s.student_id, s.full_name;',
    explanation:
      'Primary keys uniquely identify each entity (`students.student_id`), while foreign keys in junction tables (`enrollments.student_id`) enforce valid references and prevent orphan records.',
    expectedOutput: [
      { student_id: 1, full_name: 'Anya Singh', enrolled_courses: 3 },
      { student_id: 2, full_name: 'Ben Morales', enrolled_courses: 2 },
    ],
  },
};

function getTeachingExampleForConcept(conceptId) {
  return teachingExamplesByConcept[conceptId] || null;
}

function getAllTeachingExamples() {
  return Object.values(teachingExamplesByConcept);
}

module.exports = {
  teachingExamplesByConcept,
  getTeachingExampleForConcept,
  getAllTeachingExamples,
};
