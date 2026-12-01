/**
 * Exercise-specific independent worked examples for QueryCoach.
 * Each example teaches the same SQL operation as its paired exercise,
 * but uses a different scenario, table names, and column names.
 * Expected outputs are illustrative, not live database results.
 */

const teachingExamplesByExerciseId = {
  // SELECT / DISTINCT
  'select-1': {
    id: 'example-select-1', title: 'Return a complete catalogue record',
    datasetName: 'Museum catalogue (artifacts)',
    question: 'Show every column and every row stored in the artifacts table.',
    query: 'SELECT *\nFROM artifacts;',
    explanation: 'SELECT * returns every column, and omitting WHERE keeps every row. This is the same all-columns/all-rows operation as the exercise, on a different table.',
    expectedOutput: [{ artifact_id: 1, artifact_name: 'Bronze Bowl', era: 'Ancient', room_id: 3 }, { artifact_id: 2, artifact_name: 'Silk Scroll', era: 'Medieval', room_id: 1 }]
  },
  'select-2': {
    id: 'example-select-2', title: 'Choose only the requested fields',
    datasetName: 'Travel booking (journeys)',
    question: 'For every journey, display only its destination, departure_date, and ticket_class.',
    query: 'SELECT destination, departure_date, ticket_class\nFROM journeys;',
    explanation: 'Write only the required column names after SELECT, separated by commas. Do not use * when the task asks for a specific subset of columns.',
    expectedOutput: [{ destination: 'Jaipur', departure_date: '2026-07-12', ticket_class: 'Sleeper' }, { destination: 'Kochi', departure_date: '2026-07-15', ticket_class: 'AC' }]
  },
  'select-3': {
    id: 'example-select-3', title: 'Remove repeated values with DISTINCT',
    datasetName: 'Music platform (albums)',
    question: 'List each distinct music genre represented in the albums table.',
    query: 'SELECT DISTINCT genre\nFROM albums;',
    explanation: 'DISTINCT removes duplicate values from the selected result column. It does not change the source table.',
    expectedOutput: [{ genre: 'Jazz' }, { genre: 'Rock' }, { genre: 'Classical' }]
  },
  'select-4': {
    id: 'example-select-4', title: 'Find unique locations',
    datasetName: 'Food delivery (restaurants)',
    question: 'Show each location only once from the restaurants table.',
    query: 'SELECT DISTINCT location\nFROM restaurants;',
    explanation: 'DISTINCT is applied immediately after SELECT so repeated location values appear only once.',
    expectedOutput: [{ location: 'Pune' }, { location: 'Mumbai' }, { location: 'Nashik' }]
  },

  // WHERE
  'where-1': {
    id: 'example-where-1', title: 'Filter using a strict greater-than condition',
    datasetName: 'Retail store (products)',
    question: 'Find product_name and unit_price for products priced above 2500.',
    query: 'SELECT product_name, unit_price\nFROM products\nWHERE unit_price > 2500;',
    explanation: 'WHERE filters rows before they are returned. The > operator means strictly greater than, so a value equal to 2500 is excluded.',
    expectedOutput: [{ product_name: 'Coffee Grinder', unit_price: 3299 }, { product_name: 'Desk Lamp', unit_price: 2799 }]
  },
  'where-2': {
    id: 'example-where-2', title: 'Filter rows by an exact text value',
    datasetName: 'Learning platform (courses)',
    question: 'List course_title and course_status for courses whose course_status is published.',
    query: "SELECT course_title, course_status\nFROM courses\nWHERE course_status = 'published';",
    explanation: 'Use = in WHERE to match an exact value. Text values must be enclosed in single quotes.',
    expectedOutput: [{ course_title: 'Intro to Python', course_status: 'published' }, { course_title: 'Data Visualisation', course_status: 'published' }]
  },
  'where-3': {
    id: 'example-where-3', title: 'Find rows with a missing value',
    datasetName: 'Event registration (attendees)',
    question: 'Find attendee_name and phone_extension for attendees whose phone_extension has no value.',
    query: 'SELECT attendee_name, phone_extension\nFROM attendees\nWHERE phone_extension IS NULL;',
    explanation: 'NULL represents a missing or unknown value. Test it with IS NULL, not = NULL.',
    expectedOutput: [{ attendee_name: 'Riya Shah', phone_extension: null }, { attendee_name: 'Kabir Rao', phone_extension: null }]
  },
  'where-4': {
    id: 'example-where-4', title: 'Combine an IN list with another condition',
    datasetName: 'Training centre (learners)',
    question: 'Return learner_name and score for learners in batch 2 or 5 whose score is at least 80.',
    query: 'SELECT learner_name, score\nFROM learners\nWHERE batch_id IN (2, 5)\n  AND score >= 80;',
    explanation: 'IN checks membership in a list of allowed values. AND requires the same row to satisfy the score threshold as well.',
    expectedOutput: [{ learner_name: 'Anaya', score: 91 }, { learner_name: 'Dev', score: 84 }]
  },

  // ORDER BY / LIMIT
  'orderby-1': {
    id: 'example-orderby-1', title: 'Sort from highest value to lowest',
    datasetName: 'Fitness app (workouts)',
    question: 'List workout_name and calories_burned, with the highest calorie count first.',
    query: 'SELECT workout_name, calories_burned\nFROM workouts\nORDER BY calories_burned DESC;',
    explanation: 'ORDER BY sorts the result. DESC places larger values before smaller values.',
    expectedOutput: [{ workout_name: 'Cycling', calories_burned: 620 }, { workout_name: 'Running', calories_burned: 480 }]
  },
  'orderby-2': {
    id: 'example-orderby-2', title: 'Sort values in ascending order',
    datasetName: 'Property listings (apartments)',
    question: 'List apartment_name and monthly_rent from the lowest rent to the highest.',
    query: 'SELECT apartment_name, monthly_rent\nFROM apartments\nORDER BY monthly_rent ASC;',
    explanation: 'ASC sorts from the smallest value to the largest. It is also the default ORDER BY direction.',
    expectedOutput: [{ apartment_name: 'Maple Studio', monthly_rent: 12000 }, { apartment_name: 'Lake View', monthly_rent: 18500 }]
  },
  'orderby-3': {
    id: 'example-orderby-3', title: 'Return only the top five rows',
    datasetName: 'News portal (articles)',
    question: 'Show the five most-read article titles and view counts.',
    query: 'SELECT article_title, view_count\nFROM articles\nORDER BY view_count DESC\nLIMIT 5;',
    explanation: 'Sort by the measure in descending order first, then LIMIT 5 keeps only the first five rows.',
    expectedOutput: [{ article_title: 'City Marathon', view_count: 9200 }, { article_title: 'Monsoon Guide', view_count: 8100 }]
  },
  'orderby-4': {
    id: 'example-orderby-4', title: 'Get the three latest records',
    datasetName: 'Parcel service (shipments)',
    question: 'Return parcel_code and shipped_on for the three most recently shipped parcels.',
    query: 'SELECT parcel_code, shipped_on\nFROM shipments\nORDER BY shipped_on DESC\nLIMIT 3;',
    explanation: 'Dates in a sortable ISO format can be ordered with DESC to put the latest dates first. LIMIT 3 returns the three newest rows.',
    expectedOutput: [{ parcel_code: 'PX-204', shipped_on: '2026-11-28' }, { parcel_code: 'PX-199', shipped_on: '2026-11-25' }]
  },

  // Aggregates
  'aggregate-1': {
    id: 'example-aggregate-1', title: 'Count every record',
    datasetName: 'Clinic (appointments)',
    question: 'Count all appointments and name the result total_appointments.',
    query: 'SELECT COUNT(*) AS total_appointments\nFROM appointments;',
    explanation: 'COUNT(*) counts every row, including rows where some individual columns contain NULL. AS gives the result column a readable name.',
    expectedOutput: [{ total_appointments: 248 }]
  },
  'aggregate-2': {
    id: 'example-aggregate-2', title: 'Add a numeric column',
    datasetName: 'Café (daily_sales)',
    question: 'Calculate the sum of all cash_total values and call it total_cash.',
    query: 'SELECT SUM(cash_total) AS total_cash\nFROM daily_sales;',
    explanation: 'SUM(column) adds the non-NULL numeric values in that column and returns one summary row.',
    expectedOutput: [{ total_cash: 48750.5 }]
  },
  'aggregate-3': {
    id: 'example-aggregate-3', title: 'Calculate a rounded average for a filtered group',
    datasetName: 'Sports academy (players)',
    question: 'Find the average points for players in squad 3, rounded to two decimal places, as average_points.',
    query: 'SELECT ROUND(AVG(points), 2) AS average_points\nFROM players\nWHERE squad_id = 3;',
    explanation: 'WHERE first restricts the rows to squad 3. AVG calculates their mean, and ROUND(..., 2) keeps two digits after the decimal point.',
    expectedOutput: [{ average_points: 18.67 }]
  },
  'aggregate-4': {
    id: 'example-aggregate-4', title: 'Return multiple aggregate measures together',
    datasetName: 'Energy monitor (meter_readings)',
    question: 'In one result row, show the minimum, maximum, and count of non-missing voltage readings.',
    query: 'SELECT MIN(voltage) AS min_voltage,\n       MAX(voltage) AS max_voltage,\n       COUNT(voltage) AS measured_count\nFROM meter_readings;',
    explanation: 'Several aggregate functions can appear in one SELECT. COUNT(voltage) ignores NULL voltage values, while MIN and MAX find the extremes.',
    expectedOutput: [{ min_voltage: 218.4, max_voltage: 242.1, measured_count: 96 }]
  },

  // GROUP BY / HAVING
  'groupby-1': {
    id: 'example-groupby-1', title: 'Count rows in each category',
    datasetName: 'Help desk (support_tickets)',
    question: 'Count tickets for each category and return category and ticket_count.',
    query: 'SELECT category, COUNT(*) AS ticket_count\nFROM support_tickets\nGROUP BY category;',
    explanation: 'GROUP BY creates one group for each distinct category. COUNT(*) then counts how many rows belong to each group.',
    expectedOutput: [{ category: 'Billing', ticket_count: 18 }, { category: 'Technical', ticket_count: 27 }]
  },
  'groupby-2': {
    id: 'example-groupby-2', title: 'Calculate an average for each group',
    datasetName: 'Online learning (quiz_attempts)',
    question: 'For attempts with a known course_id, calculate the average score per course, rounded to two decimals.',
    query: 'SELECT course_id, ROUND(AVG(score), 2) AS avg_score\nFROM quiz_attempts\nWHERE course_id IS NOT NULL\nGROUP BY course_id;',
    explanation: 'WHERE removes rows without a course_id before grouping. GROUP BY course_id makes one group per course, and AVG computes each group average.',
    expectedOutput: [{ course_id: 10, avg_score: 76.25 }, { course_id: 12, avg_score: 82.5 }]
  },
  'groupby-3': {
    id: 'example-groupby-3', title: 'Keep only groups meeting a count threshold',
    datasetName: 'Library (book_loans)',
    question: 'Show branch_id and loan_count for branches with at least 20 loans, excluding rows with no branch_id.',
    query: 'SELECT branch_id, COUNT(*) AS loan_count\nFROM book_loans\nWHERE branch_id IS NOT NULL\nGROUP BY branch_id\nHAVING COUNT(*) >= 20;',
    explanation: 'WHERE filters source rows before grouping. HAVING filters the completed groups using an aggregate condition such as COUNT(*).',
    expectedOutput: [{ branch_id: 2, loan_count: 24 }, { branch_id: 4, loan_count: 31 }]
  },
  'groupby-4': {
    id: 'example-groupby-4', title: 'Sum values per group and sort the totals',
    datasetName: 'Restaurant (order_items)',
    question: 'For each menu_item_id, calculate total quantity sold, keep totals above 100, and sort largest total first.',
    query: 'SELECT menu_item_id, SUM(quantity) AS units_sold\nFROM order_items\nGROUP BY menu_item_id\nHAVING SUM(quantity) > 100\nORDER BY units_sold DESC;',
    explanation: 'GROUP BY forms one group per item, SUM adds quantities within each group, HAVING filters groups by their total, and ORDER BY sorts those totals.',
    expectedOutput: [{ menu_item_id: 7, units_sold: 245 }, { menu_item_id: 3, units_sold: 182 }]
  },
    // INNER JOIN
  'innerjoin-1': {
    id: 'example-innerjoin-1', title: 'Match related rows with INNER JOIN',
    datasetName: 'University (registrations and learners)',
    question: 'List registration_code, learner_name, and programme_name for registrations that have matching learner and programme records.',
    query: 'SELECT r.registration_code, l.learner_name, p.programme_name\nFROM registrations r\nINNER JOIN learners l ON r.learner_id = l.learner_id\nINNER JOIN programmes p ON r.programme_id = p.programme_id;',
    explanation: 'INNER JOIN keeps only rows with matching keys. Joining two lookup tables lets one result combine fields from all three related tables.',
    expectedOutput: [{ registration_code: 'RG-12', learner_name: 'Meera', programme_name: 'Design' }, { registration_code: 'RG-18', learner_name: 'Arjun', programme_name: 'Analytics' }]
  },
  'innerjoin-2': {
    id: 'example-innerjoin-2', title: 'Join two tables and filter the joined rows',
    datasetName: 'Cinema (screenings and halls)',
    question: 'Return screening_title and hall_name for screenings whose screening_status is scheduled.',
    query: "SELECT s.screening_title, h.hall_name\nFROM screenings s\nINNER JOIN halls h ON s.hall_id = h.hall_id\nWHERE s.screening_status = 'scheduled';",
    explanation: 'The INNER JOIN matches each screening to its hall. WHERE then keeps only joined rows whose status is scheduled.',
    expectedOutput: [{ screening_title: 'Evening Show', hall_name: 'Hall 2' }, { screening_title: 'Premiere', hall_name: 'Hall 1' }]
  },
  'innerjoin-3': {
    id: 'example-innerjoin-3', title: 'Join through a linking table and filter by a named entity',
    datasetName: 'Events (volunteers, assignments, events)',
    question: 'List volunteer_name and hours_committed for volunteers assigned to the event named Community Cleanup.',
    query: "SELECT v.volunteer_name, a.hours_committed\nFROM volunteers v\nINNER JOIN volunteer_assignments a ON v.volunteer_id = a.volunteer_id\nINNER JOIN events e ON a.event_id = e.event_id\nWHERE e.event_name = 'Community Cleanup';",
    explanation: 'The assignment table connects volunteers to events. Join through that bridge table, then filter on the event name.',
    expectedOutput: [{ volunteer_name: 'Sana', hours_committed: 4 }, { volunteer_name: 'Rahul', hours_committed: 3 }]
  },
  'innerjoin-4': {
    id: 'example-innerjoin-4', title: 'Aggregate values after joining tables',
    datasetName: 'Delivery service (routes and deliveries)',
    question: 'Join routes to deliveries, calculate total package_weight per route, and sort routes by total weight descending.',
    query: 'SELECT r.route_name, SUM(d.package_weight) AS total_weight\nFROM routes r\nINNER JOIN deliveries d ON r.route_id = d.route_id\nGROUP BY r.route_id, r.route_name\nORDER BY total_weight DESC;',
    explanation: 'INNER JOIN connects each delivery to its route. GROUP BY creates one result per route, SUM totals its weights, and ORDER BY ranks the totals.',
    expectedOutput: [{ route_name: 'North Route', total_weight: 184.5 }, { route_name: 'Central Route', total_weight: 151 }]
  },

  // LEFT JOIN
  'leftjoin-1': {
    id: 'example-leftjoin-1', title: 'Keep every row from the left table',
    datasetName: 'Animal shelter (pets and adoptions)',
    question: 'Show every pet name and any adoption date, including pets that have not been adopted.',
    query: 'SELECT p.pet_name, a.adoption_date\nFROM pets p\nLEFT JOIN adoptions a ON p.pet_id = a.pet_id;',
    explanation: 'LEFT JOIN preserves every pet from the left table. When no adoption matches, adoption_date is NULL.',
    expectedOutput: [{ pet_name: 'Milo', adoption_date: '2026-04-12' }, { pet_name: 'Coco', adoption_date: null }]
  },
  'leftjoin-2': {
    id: 'example-leftjoin-2', title: 'Find rows with no matching record',
    datasetName: 'Venue booking (venues and bookings)',
    question: 'Find venue_name values for venues that do not have a matching booking.',
    query: 'SELECT v.venue_name\nFROM venues v\nLEFT JOIN bookings b ON v.venue_id = b.venue_id\nWHERE b.booking_id IS NULL;',
    explanation: 'LEFT JOIN keeps all venues. A missing booking produces NULL in booking columns; filtering a non-nullable booking key with IS NULL identifies unmatched venues.',
    expectedOutput: [{ venue_name: 'Garden Room' }, { venue_name: 'Studio West' }]
  },
  'leftjoin-3': {
    id: 'example-leftjoin-3', title: 'Count optional child rows as zero',
    datasetName: 'Publishing (authors and publications)',
    question: 'Show every author and the number of publications they have, including authors with zero publications.',
    query: 'SELECT a.author_name, COUNT(p.publication_id) AS publication_count\nFROM authors a\nLEFT JOIN publications p ON a.author_id = p.author_id\nGROUP BY a.author_id, a.author_name;',
    explanation: 'LEFT JOIN preserves authors without publications. COUNT(child_primary_key) ignores the NULL placeholder and therefore returns 0 for an author with no child row; COUNT(*) would return 1.',
    expectedOutput: [{ author_name: 'Nina', publication_count: 3 }, { author_name: 'Omar', publication_count: 0 }]
  },
  'leftjoin-4': {
    id: 'example-leftjoin-4', title: 'Find unmatched rows in a linking table',
    datasetName: 'Courses (learners and enrollments)',
    question: 'Find learners who are not enrolled in any course.',
    query: 'SELECT l.learner_name\nFROM learners l\nLEFT JOIN enrollments e ON l.learner_id = e.learner_id\nWHERE e.enrollment_id IS NULL;',
    explanation: 'LEFT JOIN retains every learner. Rows without an enrollment have NULL on the enrollment side, which the WHERE condition selects.',
    expectedOutput: [{ learner_name: 'Isha' }, { learner_name: 'Manav' }]
  },

  // Subqueries
  'subqueries-1': {
    id: 'example-subqueries-1', title: 'Compare a value with a scalar subquery',
    datasetName: 'Retail (products)',
    question: 'Find products whose unit_price is greater than the average unit_price across the entire products table.',
    query: 'SELECT product_name, unit_price\nFROM products\nWHERE unit_price > (SELECT AVG(unit_price) FROM products);',
    explanation: 'The inner SELECT returns one scalar value: the overall average price. The outer WHERE compares each product price against that value.',
    expectedOutput: [{ product_name: 'Espresso Machine', unit_price: 8999 }, { product_name: 'Air Fryer', unit_price: 6499 }]
  },
  'subqueries-2': {
    id: 'example-subqueries-2', title: 'Use IN with a multi-row subquery',
    datasetName: 'University (learners and programmes)',
    question: 'Find learners whose programme_id belongs to programmes with annual_fee above 75000.',
    query: 'SELECT learner_name, programme_id\nFROM learners\nWHERE programme_id IN (\n  SELECT programme_id\n  FROM programmes\n  WHERE annual_fee > 75000\n);',
    explanation: 'The inner query can return several programme IDs. IN checks whether each outer learner row has a programme_id in that returned set.',
    expectedOutput: [{ learner_name: 'Aarav', programme_id: 4 }, { learner_name: 'Diya', programme_id: 6 }]
  },
  'subqueries-3': {
    id: 'example-subqueries-3', title: 'Exclude values returned by a subquery',
    datasetName: 'Streaming service (viewers and watch_history)',
    question: 'Find viewers whose viewer_id is not present in watch_history, excluding NULL viewer IDs in the subquery.',
    query: 'SELECT viewer_name\nFROM viewers\nWHERE viewer_id NOT IN (\n  SELECT viewer_id\n  FROM watch_history\n  WHERE viewer_id IS NOT NULL\n);',
    explanation: 'NOT IN excludes IDs returned by the inner query. Filtering NULL from the subquery is important because NULL inside a NOT IN set can make comparisons unknown.',
    expectedOutput: [{ viewer_name: 'Tara' }, { viewer_name: 'Neil' }]
  },
  'subqueries-4': {
    id: 'example-subqueries-4', title: 'Correlate a subquery to each outer group',
    datasetName: 'Sports league (players)',
    question: 'Return players whose points equal the maximum points scored by players on their own team.',
    query: 'SELECT p.player_name, p.team_id, p.points\nFROM players p\nWHERE p.points = (\n  SELECT MAX(p2.points)\n  FROM players p2\n  WHERE p2.team_id = p.team_id\n);',
    explanation: 'The inner query is correlated because it refers to p.team_id from the outer row. It calculates a different team maximum for each player being checked.',
    expectedOutput: [{ player_name: 'Asha', team_id: 1, points: 31 }, { player_name: 'Kabir', team_id: 2, points: 28 }]
  },

  // CASE
  'case-1': {
    id: 'example-case-1', title: 'Assign labels using ordered CASE conditions',
    datasetName: 'Exam portal (attempts)',
    question: 'Return student_name, marks, and result_band: High for marks at least 80, Mid for marks at least 50, and Low otherwise.',
    query: "SELECT student_name, marks,\n       CASE\n         WHEN marks >= 80 THEN 'High'\n         WHEN marks >= 50 THEN 'Mid'\n         ELSE 'Low'\n       END AS result_band\nFROM attempts;",
    explanation: 'CASE checks WHEN conditions from top to bottom and returns the first matching label. Put the higher threshold first so it is not captured by a lower range.',
    expectedOutput: [{ student_name: 'Aditi', marks: 88, result_band: 'High' }, { student_name: 'Rohan', marks: 63, result_band: 'Mid' }]
  },
  'case-2': {
    id: 'example-case-2', title: 'Classify every row into three numeric bands',
    datasetName: 'Subscription service (plans)',
    question: 'Return plan_name, monthly_fee, and fee_tier: Premium for fee >= 1000, Regular for fee >= 500, otherwise Basic.',
    query: "SELECT plan_name, monthly_fee,\n       CASE\n         WHEN monthly_fee >= 1000 THEN 'Premium'\n         WHEN monthly_fee >= 500 THEN 'Regular'\n         ELSE 'Basic'\n       END AS fee_tier\nFROM plans;",
    explanation: 'A multi-branch CASE expression creates a label for every source row. The ELSE branch handles values that match none of the earlier conditions.',
    expectedOutput: [{ plan_name: 'Pro', monthly_fee: 1200, fee_tier: 'Premium' }, { plan_name: 'Starter', monthly_fee: 299, fee_tier: 'Basic' }]
  },
  'case-3': {
    id: 'example-case-3', title: 'Use CASE to label NULL and non-NULL values',
    datasetName: 'Customer directory (contacts)',
    question: 'Return contact_name and contact_status, showing Missing when alternate_email is NULL and Available otherwise.',
    query: "SELECT contact_name,\n       CASE\n         WHEN alternate_email IS NULL THEN 'Missing'\n         ELSE 'Available'\n       END AS contact_status\nFROM contacts;",
    explanation: 'CASE can test IS NULL and return a readable label. ELSE handles every row where the value is not NULL.',
    expectedOutput: [{ contact_name: 'Mira', contact_status: 'Available' }, { contact_name: 'Jay', contact_status: 'Missing' }]
  },
  'case-4': {
    id: 'example-case-4', title: 'Count categories with conditional aggregation',
    datasetName: 'Parcel service (shipments)',
    question: 'Return one row with delayed_count and on_time_count using SUM(CASE WHEN ... THEN 1 ELSE 0 END).',
    query: "SELECT SUM(CASE WHEN delivery_status = 'delayed' THEN 1 ELSE 0 END) AS delayed_count,\n       SUM(CASE WHEN delivery_status = 'on_time' THEN 1 ELSE 0 END) AS on_time_count\nFROM shipments;",
    explanation: 'Each CASE contributes 1 when a row meets its condition and 0 otherwise. SUM adds those flags to count each category in a single result row.',
    expectedOutput: [{ delayed_count: 12, on_time_count: 88 }]
  },
    // Window functions
  'window-1': {
    id: 'example-window-1', title: 'Number rows in a sorted result',
    datasetName: 'Reading app (reading_logs)',
    question: 'Return reader_name, pages_read, and a row number assigned in descending order of pages_read.',
    query: 'SELECT reader_name, pages_read,\n       ROW_NUMBER() OVER (ORDER BY pages_read DESC) AS reading_position\nFROM reading_logs;',
    explanation: 'ROW_NUMBER assigns a unique sequential number to each row. ORDER BY inside OVER defines the order used for numbering without collapsing rows.',
    expectedOutput: [{ reader_name: 'Maya', pages_read: 42, reading_position: 1 }, { reader_name: 'Ishaan', pages_read: 35, reading_position: 2 }]
  },
  'window-2': {
    id: 'example-window-2', title: 'Compare RANK and DENSE_RANK when values tie',
    datasetName: 'Tournament (match_scores)',
    question: 'Return player_name, points, RANK, and DENSE_RANK ordered by points descending.',
    query: 'SELECT player_name, points,\n       RANK() OVER (ORDER BY points DESC) AS points_rank,\n       DENSE_RANK() OVER (ORDER BY points DESC) AS points_dense_rank\nFROM match_scores;',
    explanation: 'Both functions give tied values the same rank. RANK leaves gaps after ties (1, 1, 3), while DENSE_RANK does not (1, 1, 2).',
    expectedOutput: [{ player_name: 'Aarav', points: 98, points_rank: 1, points_dense_rank: 1 }, { player_name: 'Diya', points: 91, points_rank: 2, points_dense_rank: 2 }, { player_name: 'Neil', points: 91, points_rank: 2, points_dense_rank: 2 }, { player_name: 'Sara', points: 84, points_rank: 4, points_dense_rank: 3 }]
  },
  'window-3': {
    id: 'example-window-3', title: 'Rank rows separately inside each group',
    datasetName: 'Retail chain (staff_scores)',
    question: 'For staff with a known store_id, return store_id, staff_name, score, and DENSE_RANK within each store ordered by score descending.',
    query: 'SELECT store_id, staff_name, score,\n       DENSE_RANK() OVER (PARTITION BY store_id ORDER BY score DESC) AS store_rank\nFROM staff_scores\nWHERE store_id IS NOT NULL;',
    explanation: 'PARTITION BY restarts the ranking for each store. DENSE_RANK gives equal scores the same rank and does not leave gaps after ties.',
    expectedOutput: [{ store_id: 1, staff_name: 'Ria', score: 95, store_rank: 1 }, { store_id: 1, staff_name: 'Om', score: 90, store_rank: 2 }, { store_id: 2, staff_name: 'Zoya', score: 92, store_rank: 1 }]
  },
  'window-4': {
    id: 'example-window-4', title: 'Select the top row per group with ROW_NUMBER',
    datasetName: 'Sales teams (sales_reps)',
    question: 'Use ROW_NUMBER partitioned by region and ordered by revenue descending, then rep_id ascending, to return the top representative in each region.',
    query: 'WITH ranked_reps AS (\n  SELECT region, rep_id, rep_name, revenue,\n         ROW_NUMBER() OVER (\n           PARTITION BY region\n           ORDER BY revenue DESC, rep_id ASC\n         ) AS row_num\n  FROM sales_reps\n)\nSELECT region, rep_id, rep_name, revenue\nFROM ranked_reps\nWHERE row_num = 1;',
    explanation: 'ROW_NUMBER starts again in each region. The second sort key makes ties deterministic. The outer query filters to row_num = 1 to keep one top row per region.',
    expectedOutput: [{ region: 'West', rep_id: 4, rep_name: 'Leena', revenue: 95000 }, { region: 'East', rep_id: 2, rep_name: 'Karan', revenue: 91000 }]
  },

  // CTE
  'cte-1': {
    id: 'example-cte-1', title: 'Build a grouped CTE and filter its aggregate',
    datasetName: 'Library (loans)',
    question: 'Create a CTE branch_counts with branch_id and loan_count, then return only branches with at least 10 loans.',
    query: 'WITH branch_counts AS (\n  SELECT branch_id, COUNT(*) AS loan_count\n  FROM loans\n  WHERE branch_id IS NOT NULL\n  GROUP BY branch_id\n)\nSELECT branch_id, loan_count\nFROM branch_counts\nWHERE loan_count >= 10;',
    explanation: 'The CTE first calculates one count per branch. The outer SELECT reads that named result and filters the computed loan_count.',
    expectedOutput: [{ branch_id: 2, loan_count: 14 }, { branch_id: 5, loan_count: 10 }]
  },
  'cte-2': {
    id: 'example-cte-2', title: 'Join a CTE summary to a lookup table',
    datasetName: 'Training centre (course_scores and courses)',
    question: 'Create a CTE with average score per course, then join it to courses to show course_title and avg_score.',
    query: 'WITH course_averages AS (\n  SELECT course_id, ROUND(AVG(score), 2) AS avg_score\n  FROM course_scores\n  GROUP BY course_id\n)\nSELECT c.course_title, ca.avg_score\nFROM course_averages ca\nINNER JOIN courses c ON ca.course_id = c.course_id;',
    explanation: 'The CTE calculates the grouped average first. The outer query joins that summary to the course lookup table to add a descriptive course title.',
    expectedOutput: [{ course_title: 'SQL Basics', avg_score: 78.25 }, { course_title: 'Python Intro', avg_score: 84.5 }]
  },
  'cte-3': {
    id: 'example-cte-3', title: 'Chain CTEs to aggregate, filter, and join',
    datasetName: 'Delivery service (delivery_tasks and routes)',
    question: 'Use one CTE to sum delivery minutes per route, a second CTE to keep routes above 500 minutes, then join routes to show route_name and total_minutes.',
    query: 'WITH route_minutes AS (\n  SELECT route_id, SUM(minutes_taken) AS total_minutes\n  FROM delivery_tasks\n  GROUP BY route_id\n), busy_routes AS (\n  SELECT route_id, total_minutes\n  FROM route_minutes\n  WHERE total_minutes > 500\n)\nSELECT r.route_name, b.total_minutes\nFROM busy_routes b\nINNER JOIN routes r ON b.route_id = r.route_id;',
    explanation: 'The first CTE creates the aggregate. The second CTE filters that aggregate. The final query joins the filtered CTE to a lookup table for its route name.',
    expectedOutput: [{ route_name: 'Airport Route', total_minutes: 740 }, { route_name: 'Harbour Route', total_minutes: 615 }]
  },
  'cte-4': {
    id: 'example-cte-4', title: 'Walk a hierarchy with a recursive CTE',
    datasetName: 'Organisation chart (staff)',
    question: 'Starting from manager_id 10 at level 0, recursively list that manager and all direct or indirect reports with their hierarchy level.',
    query: 'WITH RECURSIVE team_tree AS (\n  SELECT staff_id, staff_name, manager_id, 0 AS level\n  FROM staff\n  WHERE staff_id = 10\n  UNION ALL\n  SELECT s.staff_id, s.staff_name, s.manager_id, t.level + 1\n  FROM staff s\n  INNER JOIN team_tree t ON s.manager_id = t.staff_id\n)\nSELECT staff_id, staff_name, level\nFROM team_tree;',
    explanation: 'The anchor SELECT starts with one manager. The recursive SELECT repeatedly finds staff whose manager_id matches a row already found, increasing level at each step.',
    expectedOutput: [{ staff_id: 10, staff_name: 'Nora', level: 0 }, { staff_id: 14, staff_name: 'Irfan', level: 1 }, { staff_id: 18, staff_name: 'Pia', level: 2 }]
  },

  // Set operations and joins
  'advanced-1': {
    id: 'example-advanced-1', title: 'Combine two result sets and remove duplicates',
    datasetName: 'Community directory (volunteers and coordinators)',
    question: 'Create one distinct list of person_name values from volunteers and coordinators.',
    query: 'SELECT volunteer_name AS person_name\nFROM volunteers\nUNION\nSELECT coordinator_name AS person_name\nFROM coordinators;',
    explanation: 'UNION combines compatible SELECT results and removes duplicate rows. Both SELECT statements return the same number of columns with compatible types.',
    expectedOutput: [{ person_name: 'Aarav' }, { person_name: 'Mira' }, { person_name: 'Zoya' }]
  },
  'advanced-2': {
    id: 'example-advanced-2', title: 'Stack results while retaining duplicates',
    datasetName: 'Website analytics (mobile_events and web_events)',
    question: 'Combine event_name values from mobile and web event logs without removing duplicates.',
    query: 'SELECT event_name\nFROM mobile_events\nUNION ALL\nSELECT event_name\nFROM web_events;',
    explanation: 'UNION ALL appends the second result set to the first and preserves repeated values. Unlike UNION, it does not perform duplicate elimination.',
    expectedOutput: [{ event_name: 'login' }, { event_name: 'purchase' }, { event_name: 'login' }]
  },
  'advanced-3': {
    id: 'example-advanced-3', title: 'Join a table to itself',
    datasetName: 'Mentorship programme (staff)',
    question: 'Show each staff member beside their mentor name, where both people are rows in the same staff table.',
    query: 'SELECT s.staff_name AS learner_name, m.staff_name AS mentor_name\nFROM staff s\nINNER JOIN staff m ON s.mentor_id = m.staff_id;',
    explanation: 'A self join uses two aliases for the same table. One alias represents the staff member and the other represents the related mentor row.',
    expectedOutput: [{ learner_name: 'Ravi', mentor_name: 'Meera' }, { learner_name: 'Tara', mentor_name: 'Meera' }]
  },
  'advanced-4': {
    id: 'example-advanced-4', title: 'Generate every possible pair with CROSS JOIN',
    datasetName: 'Sports scheduling (teams and time_slots)',
    question: 'Pair every team with every available time slot.',
    query: 'SELECT t.team_name, s.slot_label\nFROM teams t\nCROSS JOIN time_slots s;',
    explanation: 'CROSS JOIN returns the Cartesian product: each row from teams is paired with every row from time_slots. No matching key is required.',
    expectedOutput: [{ team_name: 'Falcons', slot_label: 'Morning' }, { team_name: 'Falcons', slot_label: 'Evening' }, { team_name: 'Tigers', slot_label: 'Morning' }]
  },

  // Database fundamentals
  'dbfundamentals-1': {
    id: 'example-dbfundamentals-1', title: 'Check uniqueness using distinct counts',
    datasetName: 'Membership database (members)',
    question: 'Compare total rows with distinct member_id and distinct email counts to check whether both fields are unique and populated.',
    query: 'SELECT COUNT(*) AS total_rows,\n       COUNT(DISTINCT member_id) AS unique_members,\n       COUNT(DISTINCT email) AS unique_emails\nFROM members;',
    explanation: 'COUNT(DISTINCT column) counts unique non-NULL values. Comparing these counts with COUNT(*) helps reveal duplicates or missing values.',
    expectedOutput: [{ total_rows: 120, unique_members: 120, unique_emails: 118 }]
  },
  'dbfundamentals-2': {
    id: 'example-dbfundamentals-2', title: 'Look up a row through a unique indexed field',
    datasetName: 'Account directory (accounts)',
    question: 'Find the account row for the unique username alex@example.com and return its ID, display name, and account_type.',
    query: "SELECT account_id, display_name, account_type\nFROM accounts\nWHERE username = 'alex@example.com';",
    explanation: 'A UNIQUE constraint guarantees that a non-NULL username value identifies at most one row. Filtering by that field performs a targeted lookup.',
    expectedOutput: [{ account_id: 42, display_name: 'Alex Rao', account_type: 'standard' }]
  },
  'dbfundamentals-3': {
    id: 'example-dbfundamentals-3', title: 'Summarise rows in a many-to-many junction table',
    datasetName: 'Clubs database (member_clubs)',
    question: 'Count club memberships per member and return only members who belong to more than one club.',
    query: 'SELECT member_id, COUNT(club_id) AS club_count\nFROM member_clubs\nGROUP BY member_id\nHAVING COUNT(club_id) > 1;',
    explanation: 'A junction table stores each member-to-club relationship as a row. Grouping by member_id and counting club_id measures how many relationships each member has.',
    expectedOutput: [{ member_id: 3, club_count: 2 }, { member_id: 8, club_count: 4 }]
  },
  'dbfundamentals-4': {
    id: 'example-dbfundamentals-4', title: 'Audit optional foreign-key relationships',
    datasetName: 'Orders database (orders and customers)',
    question: 'Show each order ID and customer name, or the label Missing customer when the optional customer reference has no matching customer.',
    query: "SELECT o.order_id,\n       CASE WHEN c.customer_id IS NULL THEN 'Missing customer'\n            ELSE c.customer_name\n       END AS customer_link\nFROM orders o\nLEFT JOIN customers c ON o.customer_id = c.customer_id;",
    explanation: 'LEFT JOIN preserves every order. When the optional foreign key has no matching customer, the joined customer key is NULL; CASE turns that missing relationship into a readable audit label.',
    expectedOutput: [{ order_id: 501, customer_link: 'Asha' }, { order_id: 502, customer_link: 'Missing customer' }]
  }
};

const teachingExamplesByConcept = {
  select: teachingExamplesByExerciseId['select-1'],
  where: teachingExamplesByExerciseId['where-1'],
  orderby: teachingExamplesByExerciseId['orderby-1'],
  aggregate: teachingExamplesByExerciseId['aggregate-1'],
  groupby: teachingExamplesByExerciseId['groupby-1'],
  innerjoin: teachingExamplesByExerciseId['innerjoin-1'],
  leftjoin: teachingExamplesByExerciseId['leftjoin-1'],
  subqueries: teachingExamplesByExerciseId['subqueries-1'],
  case: teachingExamplesByExerciseId['case-1'],
  window: teachingExamplesByExerciseId['window-1'],
  cte: teachingExamplesByExerciseId['cte-1'],
  advanced: teachingExamplesByExerciseId['advanced-1'],
  dbfundamentals: teachingExamplesByExerciseId['dbfundamentals-1']
};

function getTeachingExampleForExercise(exerciseId) {
  return teachingExamplesByExerciseId[exerciseId] || null;
}

function getTeachingExampleForConcept(conceptId) {
  return teachingExamplesByConcept[conceptId] || null;
}

function getAllTeachingExamples() {
  return Object.values(teachingExamplesByExerciseId);
}

module.exports = {
  teachingExamplesByExerciseId,
  teachingExamplesByConcept,
  getTeachingExampleForExercise,
  getTeachingExampleForConcept,
  getAllTeachingExamples
};