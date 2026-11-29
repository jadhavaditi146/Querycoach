/**
 * Seed the exercise (employee) database with realistic sample data.
 * 6 departments, 35 employees, 12 projects, 40+ assignments.
 */

function seedExerciseDb(db) {
  const insertDept = db.prepare(
    'INSERT INTO departments (id, name, location, budget) VALUES (?, ?, ?, ?)'
  );
  const insertEmp = db.prepare(
    'INSERT INTO employees (id, first_name, last_name, email, department_id, salary, hire_date, job_title, manager_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const insertProj = db.prepare(
    'INSERT INTO projects (id, name, department_id, budget, start_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const insertEP = db.prepare(
    'INSERT INTO employee_projects (employee_id, project_id, role, hours_worked) VALUES (?, ?, ?, ?)'
  );

  const seed = db.transaction(() => {
    // --- Departments (6) ---
    const departments = [
      [1, 'Engineering',     'New York',      1500000],
      [2, 'Marketing',       'San Francisco', 800000],
      [3, 'Human Resources', 'Chicago',       500000],
      [4, 'Sales',           'Boston',        1200000],
      [5, 'Finance',         'New York',      900000],
      [6, 'Operations',      'Chicago',       700000],
    ];
    for (const d of departments) insertDept.run(...d);

    // --- Employees (35) ---
    // Managers first (no manager_id)
    const employees = [
      // Engineering managers & staff
      [1,  'Alice',   'Johnson',   'alice.johnson@company.com',    1, 145000, '2018-03-15', 'VP of Engineering',    null],
      [2,  'Bob',     'Smith',     'bob.smith@company.com',        1, 125000, '2019-01-10', 'Senior Engineer',      1],
      [3,  'Carol',   'Williams',  'carol.williams@company.com',   1, 115000, '2019-06-20', 'Senior Engineer',      1],
      [4,  'David',   'Brown',     'david.brown@company.com',      1, 95000,  '2020-02-14', 'Software Engineer',    2],
      [5,  'Eve',     'Davis',     'eve.davis@company.com',        1, 92000,  '2020-08-01', 'Software Engineer',    2],
      [6,  'Frank',   'Miller',    'frank.miller@company.com',     1, 88000,  '2021-01-15', 'Junior Engineer',      3],
      [7,  'Grace',   'Wilson',    'grace.wilson@company.com',     1, 85000,  '2021-07-01', 'Junior Engineer',      3],
      [8,  'Henry',   'Moore',     'henry.moore@company.com',      1, 105000, '2019-11-01', 'DevOps Engineer',      1],

      // Marketing
      [9,  'Irene',   'Taylor',    'irene.taylor@company.com',     2, 120000, '2018-05-20', 'Marketing Director',   null],
      [10, 'Jack',    'Anderson',  'jack.anderson@company.com',    2, 95000,  '2019-09-15', 'Marketing Manager',    9],
      [11, 'Karen',   'Thomas',    'karen.thomas@company.com',     2, 78000,  '2020-04-10', 'Content Specialist',   10],
      [12, 'Leo',     'Jackson',   'leo.jackson@company.com',      2, 72000,  '2021-03-01', 'Social Media Manager', 10],
      [13, 'Mia',     'White',     'mia.white@company.com',        2, 68000,  '2022-01-15', 'Marketing Analyst',    10],

      // Human Resources
      [14, 'Nathan',  'Harris',    'nathan.harris@company.com',    3, 110000, '2017-11-01', 'HR Director',          null],
      [15, 'Olivia',  'Martin',    'olivia.martin@company.com',    3, 85000,  '2019-02-20', 'HR Manager',           14],
      [16, 'Paul',    'Garcia',    'paul.garcia@company.com',      3, 72000,  '2020-06-15', 'Recruiter',            15],
      [17, 'Quinn',   'Martinez',  'quinn.martinez@company.com',   3, 65000,  '2021-09-01', 'HR Coordinator',       15],
      [18, 'Rachel',  'Robinson',  'rachel.robinson@company.com',  3, 70000,  '2022-03-10', 'Benefits Specialist',  15],

      // Sales
      [19, 'Samuel',  'Clark',     'samuel.clark@company.com',     4, 130000, '2018-01-10', 'Sales Director',       null],
      [20, 'Tina',    'Rodriguez', 'tina.rodriguez@company.com',   4, 105000, '2019-04-15', 'Senior Sales Rep',     19],
      [21, 'Ulysses', 'Lewis',     'ulysses.lewis@company.com',    4, 90000,  '2020-01-20', 'Sales Representative', 19],
      [22, 'Victoria','Lee',       'victoria.lee@company.com',     4, 85000,  '2020-07-01', 'Sales Representative', 20],
      [23, 'Walter',  'Walker',    'walter.walker@company.com',    4, 78000,  '2021-05-10', 'Sales Associate',      20],
      [24, 'Xena',    'Hall',      'xena.hall@company.com',        4, 72000,  '2022-02-01', 'Sales Associate',      20],

      // Finance
      [25, 'Yusuf',   'Allen',     'yusuf.allen@company.com',      5, 135000, '2017-08-15', 'Finance Director',     null],
      [26, 'Zara',    'Young',     'zara.young@company.com',       5, 110000, '2018-12-01', 'Senior Accountant',    25],
      [27, 'Adam',    'Hernandez', 'adam.hernandez@company.com',   5, 92000,  '2019-07-20', 'Financial Analyst',    25],
      [28, 'Beth',    'King',      'beth.king@company.com',        5, 85000,  '2020-10-01', 'Accountant',           26],
      [29, 'Chris',   'Wright',    'chris.wright@company.com',     5, 78000,  '2021-06-15', 'Junior Analyst',       27],

      // Operations
      [30, 'Diana',   'Lopez',     'diana.lopez@company.com',      6, 115000, '2018-04-01', 'Operations Director',  null],
      [31, 'Eric',    'Hill',      'eric.hill@company.com',        6, 95000,  '2019-10-15', 'Operations Manager',   30],
      [32, 'Fiona',   'Scott',     'fiona.scott@company.com',     6, 80000,  '2020-05-20', 'Logistics Coordinator',31],
      [33, 'George',  'Green',     'george.green@company.com',     6, 75000,  '2021-02-01', 'Supply Chain Analyst', 31],
      [34, 'Helen',   'Adams',     'helen.adams@company.com',      6, 70000,  '2022-04-10', 'Operations Analyst',   31],

      // Employee with no department (for LEFT JOIN exercises)
      [35, 'Ivan',    'Baker',     'ivan.baker@company.com',       null, 60000, '2023-01-15', 'Intern', null],
    ];
    for (const e of employees) insertEmp.run(...e);

    // --- Projects (12) ---
    const projects = [
      [1,  'Website Redesign',       1, 250000,  '2023-01-15', '2023-09-30', 'completed'],
      [2,  'Mobile App',             1, 500000,  '2023-03-01', '2024-03-01', 'active'],
      [3,  'Cloud Migration',        1, 350000,  '2023-06-01', null,         'active'],
      [4,  'Brand Refresh',          2, 150000,  '2023-02-01', '2023-08-15', 'completed'],
      [5,  'Q4 Marketing Campaign',  2, 200000,  '2023-09-01', '2023-12-31', 'completed'],
      [6,  'Employee Wellness',      3, 75000,   '2023-04-01', null,         'active'],
      [7,  'CRM Implementation',     4, 300000,  '2023-01-01', '2023-12-31', 'completed'],
      [8,  'Sales Expansion',        4, 400000,  '2023-07-01', null,         'active'],
      [9,  'Financial Audit',        5, 100000,  '2023-03-15', '2023-06-30', 'completed'],
      [10, 'Budget Planning System', 5, 180000,  '2023-08-01', null,         'active'],
      [11, 'Warehouse Optimization', 6, 220000,  '2023-05-01', '2023-11-30', 'completed'],
      [12, 'Supply Chain Overhaul',  6, 350000,  '2023-10-01', null,         'on_hold'],
    ];
    for (const p of projects) insertProj.run(...p);

    // --- Employee-Project assignments (45) ---
    const assignments = [
      // Website Redesign (project 1)
      [1,  1, 'Project Lead',      120],
      [2,  1, 'Lead Developer',    280],
      [4,  1, 'Developer',         350],
      [5,  1, 'Developer',         310],
      [8,  1, 'DevOps',            90],

      // Mobile App (project 2)
      [1,  2, 'Sponsor',           40],
      [3,  2, 'Lead Developer',    400],
      [5,  2, 'Developer',         250],
      [6,  2, 'Developer',         320],
      [7,  2, 'Developer',         280],

      // Cloud Migration (project 3)
      [2,  3, 'Technical Lead',    200],
      [8,  3, 'Lead DevOps',       380],
      [4,  3, 'Developer',         150],

      // Brand Refresh (project 4)
      [9,  4, 'Project Lead',      100],
      [10, 4, 'Manager',           180],
      [11, 4, 'Content Creator',   250],
      [12, 4, 'Social Media Lead', 200],

      // Q4 Marketing Campaign (project 5)
      [9,  5, 'Sponsor',           60],
      [10, 5, 'Campaign Manager',  220],
      [11, 5, 'Content Creator',   300],
      [12, 5, 'Social Media Lead', 280],
      [13, 5, 'Data Analyst',      150],

      // Employee Wellness (project 6)
      [14, 6, 'Project Lead',      80],
      [15, 6, 'Program Manager',   200],
      [16, 6, 'Coordinator',       160],
      [17, 6, 'Support',           120],
      [18, 6, 'Benefits Lead',     180],

      // CRM Implementation (project 7)
      [19, 7, 'Project Sponsor',   50],
      [20, 7, 'Lead User',         200],
      [21, 7, 'User',              180],
      [22, 7, 'User',              160],
      [3,  7, 'Technical Advisor', 60],

      // Sales Expansion (project 8)
      [19, 8, 'Project Lead',      100],
      [20, 8, 'Senior Rep',        250],
      [23, 8, 'Field Sales',       300],
      [24, 8, 'Field Sales',       280],

      // Financial Audit (project 9)
      [25, 9, 'Audit Lead',        120],
      [26, 9, 'Senior Auditor',    250],
      [28, 9, 'Auditor',           200],

      // Budget Planning System (project 10)
      [25, 10, 'Sponsor',          40],
      [27, 10, 'Lead Analyst',     300],
      [29, 10, 'Analyst',          250],

      // Warehouse Optimization (project 11)
      [30, 11, 'Project Lead',     100],
      [31, 11, 'Operations Lead',  280],
      [32, 11, 'Logistics Lead',   350],
      [33, 11, 'Data Analyst',     200],

      // Supply Chain Overhaul (project 12)
      [30, 12, 'Sponsor',          30],
      [31, 12, 'Project Manager',  150],
      [33, 12, 'Analyst',          100],
      [34, 12, 'Support',          80],
    ];
    for (const a of assignments) insertEP.run(...a);
  });

  seed();
}

module.exports = { seedExerciseDb };
