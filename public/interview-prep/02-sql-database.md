# SQL / Database (MySQL / Oracle) – Interview Preparation

---

## MEDIUM QUESTIONS

---

### 1. Difference Between DELETE, TRUNCATE, DROP

| Feature | DELETE | TRUNCATE | DROP |
|---|---|---|---|
| Type | DML | DDL | DDL |
| Removes | Specific rows (with WHERE) | All rows | Entire table (structure + data) |
| Rollback | Yes (inside transaction) | No (auto-commit) | No |
| WHERE clause | Yes | No | No |
| Triggers fired | Yes | No | No |
| Speed | Slow (row-by-row) | Fast (deallocates pages) | Fastest |
| Resets AUTO_INCREMENT | No | Yes (MySQL) | N/A |

```sql
-- DELETE – remove specific rows, can rollback
BEGIN;
DELETE FROM employees WHERE department = 'Temp';
ROLLBACK; -- employees are back

-- TRUNCATE – wipe all rows fast, cannot rollback
TRUNCATE TABLE audit_logs; -- instant, no going back

-- DROP – destroy the table completely
DROP TABLE temp_staging_data;
-- Table no longer exists
```

**Interview tip:** "Use `DELETE` for targeted removal in transactions. `TRUNCATE` to reset a table quickly (like clearing a staging table). `DROP` only when the table is no longer needed."

---

### 2. What Are Indexes and Why Are They Needed?

An **index** is a data structure (typically a B-Tree) that allows the database to find rows quickly without scanning every row.

**Without index (Full Table Scan):**
```sql
-- 1 million employees – scans every row
SELECT * FROM employees WHERE email = 'john@company.com';
-- Cost: O(n) = slow
```

**With index:**
```sql
CREATE INDEX idx_emp_email ON employees(email);
-- Now the DB traverses a B-Tree: O(log n) = fast

-- Composite index
CREATE INDEX idx_emp_dept_status ON employees(department_id, status);
-- Efficient for: WHERE department_id = 5 AND status = 'ACTIVE'
```

**Types of indexes:**
```sql
-- Single column
CREATE INDEX idx_name ON employees(last_name);

-- Composite (multi-column)
CREATE INDEX idx_dept_salary ON employees(department_id, salary);

-- Unique index (enforces uniqueness + speed)
CREATE UNIQUE INDEX idx_emp_email ON employees(email);

-- Full-text index (for text search)
CREATE FULLTEXT INDEX idx_desc ON products(description);
-- Usage: SELECT * FROM products WHERE MATCH(description) AGAINST('laptop');

-- Covering index (index contains all columns needed by query)
CREATE INDEX idx_covering ON employees(department_id, status, salary);
SELECT salary FROM employees WHERE department_id = 5 AND status = 'ACTIVE';
-- No table lookup needed – all data in index itself
```

---

### 3. Primary Key vs Unique Key

| Feature | Primary Key | Unique Key |
|---|---|---|
| Uniqueness | Yes | Yes |
| NULL allowed | No | Yes (one NULL per column in most DBs) |
| Per table | Only one | Multiple allowed |
| Clustered index | Yes (auto in MySQL InnoDB) | No (secondary index) |
| Purpose | Row identity | Business uniqueness |

```sql
CREATE TABLE employees (
    id          BIGINT      NOT NULL AUTO_INCREMENT,
    employee_code VARCHAR(20) NOT NULL,
    email       VARCHAR(255) NOT NULL,
    pan_number  VARCHAR(10),

    PRIMARY KEY (id),                          -- identity, clustered index
    UNIQUE KEY uk_emp_code (employee_code),    -- business identifier
    UNIQUE KEY uk_email (email),               -- login uniqueness
    UNIQUE KEY uk_pan (pan_number)             -- allows one NULL
);
```

**Clustered vs Non-Clustered:**
- In MySQL InnoDB, the **Primary Key IS the clustered index** — physical row order matches PK order
- All secondary indexes (UNIQUE, regular) store the PK value as a pointer to the actual row

---

### 4. Explain Joins (INNER, LEFT, RIGHT)

```
Tables:
employees: id, name, dept_id
departments: id, dept_name
```

```sql
-- INNER JOIN – only matching rows in BOTH tables
SELECT e.name, d.dept_name
FROM employees e
INNER JOIN departments d ON e.dept_id = d.id;
-- Returns only employees WHO HAVE a valid department

-- LEFT JOIN (LEFT OUTER JOIN) – all rows from LEFT table
SELECT e.name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.id;
-- Returns ALL employees; dept_name is NULL for those without a department

-- RIGHT JOIN – all rows from RIGHT table
SELECT e.name, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.id;
-- Returns ALL departments; name is NULL for departments with no employees

-- FULL OUTER JOIN – all rows from both (MySQL uses UNION)
SELECT e.name, d.dept_name FROM employees e
LEFT JOIN departments d ON e.dept_id = d.id
UNION
SELECT e.name, d.dept_name FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.id;

-- SELF JOIN – join a table with itself
SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.id;

-- CROSS JOIN – Cartesian product (all combinations)
SELECT e.name, d.dept_name
FROM employees e
CROSS JOIN departments d; -- every employee paired with every department
```

---

### 5. ACID Properties

| Property | Meaning | Example |
|---|---|---|
| **Atomicity** | All or nothing | Bank transfer: debit + credit both succeed or both rollback |
| **Consistency** | DB stays valid before and after | Balance can't go negative if constraint exists |
| **Isolation** | Concurrent transactions don't interfere | Two simultaneous seat bookings don't both succeed |
| **Durability** | Committed data survives crashes | Written to WAL (Write-Ahead Log) |

```sql
-- Atomicity example
BEGIN TRANSACTION;
UPDATE accounts SET balance = balance - 5000 WHERE id = 1;  -- debit
UPDATE accounts SET balance = balance + 5000 WHERE id = 2;  -- credit
-- If second UPDATE fails → ROLLBACK → both operations undone
COMMIT;

-- Isolation levels in MySQL:
-- READ UNCOMMITTED – can see dirty (uncommitted) data
-- READ COMMITTED   – only sees committed data (Oracle default)
-- REPEATABLE READ  – same reads within transaction (MySQL InnoDB default)
-- SERIALIZABLE     – full isolation, highest consistency, lowest concurrency

SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;
```

**Isolation problems:**
- **Dirty Read:** Reading uncommitted data from another transaction
- **Non-repeatable Read:** Reading same row twice gives different results (another transaction committed between reads)
- **Phantom Read:** Query returns different set of rows (another transaction inserted/deleted between reads)

---

### 6. Normalization vs Denormalization

**Normalization** reduces data redundancy by organizing data into multiple tables.

```
1NF: Each column has atomic values, no repeating groups
2NF: 1NF + no partial dependency on composite PK
3NF: 2NF + no transitive dependency

-- Unnormalized (storing manager_name with employee)
employees: id, name, dept_id, dept_name, manager_name
-- dept_name and manager_name repeat for every employee in same dept

-- Normalized (3NF)
employees: id, name, dept_id
departments: id, dept_name, manager_id
managers: id, name
```

**Denormalization** intentionally adds redundancy for read performance.

```sql
-- Normalized: JOIN needed every time
SELECT o.id, c.name, p.title, oi.quantity, oi.price
FROM orders o
JOIN customers c ON o.customer_id = c.id
JOIN order_items oi ON o.id = oi.order_id
JOIN products p ON oi.product_id = p.id;

-- Denormalized: One table for reporting
CREATE TABLE order_summary (
    order_id      BIGINT,
    customer_name VARCHAR(100),  -- redundant but fast to query
    product_title VARCHAR(200),  -- redundant but fast to query
    quantity      INT,
    price         DECIMAL(10,2),
    order_date    DATE
);
-- Used in reporting/analytics where read speed > storage cost
```

**Rule of thumb:** Normalize for OLTP (transactions). Denormalize for OLAP (analytics, reporting, data warehouses).

---

### 7. What Is Connection Pooling?

Creating a DB connection is expensive (~50-100ms). Connection pooling **reuses** pre-created connections.

```
Without pooling:
Request → Create Connection → Query → Close Connection → Request
                ↑ 50-100ms overhead per request

With pooling:
Pool: [conn1, conn2, conn3, ... conn20]  (pre-created at startup)
Request → Borrow conn1 → Query → Return conn1 to pool → Request
                ↑ ~1ms overhead
```

```yaml
# Spring Boot HikariCP (default pool) configuration
spring:
  datasource:
    url: jdbc:mysql://localhost:3306/hrms
    username: root
    password: secret
    hikari:
      minimum-idle: 5           # min connections always open
      maximum-pool-size: 20     # max connections
      connection-timeout: 30000 # wait 30s for a free connection
      idle-timeout: 600000      # close idle connection after 10min
      max-lifetime: 1800000     # recycle connections after 30min
      pool-name: HrmsHikariPool
```

```java
// HikariCP is Spring Boot's default – zero config needed
// Just add datasource properties and it auto-configures

// If you get: "Unable to acquire JDBC Connection" → pool exhausted
// Fix: increase maximum-pool-size OR fix connection leaks

// Connection leak example – BAD (connection never returned)
public void processData() {
    Connection conn = dataSource.getConnection(); // borrowed
    // ... processing
    // conn.close() MISSING → pool exhausted over time
}

// Fixed
public void processData() {
    try (Connection conn = dataSource.getConnection()) { // auto-closed
        // processing
    }
}
```

---

## HARD QUESTIONS

---

### 8. How Do Indexes Work Internally (B-Tree)?

A **B-Tree (Balanced Tree)** index keeps data sorted and allows searches, insertions, deletions in O(log n).

```
B-Tree index on employees.salary:
                    [50000]
                   /        \
          [25000, 35000]    [75000, 90000]
         /    |    \         |         \
    [10k] [30k] [40k]    [60k,70k]  [80k,100k]
     ↓      ↓     ↓          ↓           ↓
   rows   rows  rows       rows         rows

-- Query: WHERE salary BETWEEN 30000 AND 60000
-- Tree traversal: O(log n) to find 30000, then sequential scan to 60000
```

**B-Tree vs B+Tree (MySQL InnoDB uses B+Tree):**
- B+Tree stores ALL data only in leaf nodes
- Leaf nodes are **linked list** → efficient range scans
- Internal nodes only store keys (navigation)

```
B+Tree (InnoDB):
Internal: [25000 | 50000 | 75000]       ← only keys
           ↓       ↓       ↓
Leaf:  [10k→20k→25k] → [30k→40k→50k] → [60k→70k→75k] → [80k→100k]
                     ↑linked list↑
-- Range scan: find start leaf, traverse linked list
```

**Clustered vs Secondary Index in InnoDB:**
```sql
-- Clustered index (Primary Key): leaf nodes contain ACTUAL ROW DATA
-- employee PK = 5 → leaf node has all columns of employee 5

-- Secondary index: leaf nodes contain PK value
-- email index → leaf stores (email, PK) → then fetch row using PK (index lookup)
-- This is called a "Double Index Lookup" or "Bookmark Lookup"

-- Covering index avoids the second lookup:
CREATE INDEX idx_covering ON employees(status, salary, name);
SELECT name, salary FROM employees WHERE status = 'ACTIVE';
-- All needed columns (name, salary) are IN the index → no table lookup
```

---

### 9. Explain Execution Plan and Query Optimization

```sql
-- MySQL EXPLAIN
EXPLAIN SELECT e.name, d.dept_name
FROM employees e
JOIN departments d ON e.dept_id = d.id
WHERE e.status = 'ACTIVE'
ORDER BY e.last_name;

-- Output columns:
-- id:         step order
-- select_type: SIMPLE, SUBQUERY, UNION
-- table:      which table
-- type:       ALL (full scan) | index | range | ref | eq_ref | const (best→worst)
-- possible_keys: indexes that COULD be used
-- key:        index actually used (NULL = no index)
-- key_len:    bytes of index used
-- rows:       estimated rows examined
-- Extra:      Using filesort, Using temporary, Using index (cover)

-- type = ALL means full table scan → ADD INDEX
-- Extra = "Using filesort" → add index on ORDER BY column
-- Extra = "Using temporary" → optimize GROUP BY / DISTINCT
```

**Query optimization techniques:**
```sql
-- 1. Use indexes on WHERE, JOIN, ORDER BY, GROUP BY columns

-- 2. Avoid functions on indexed columns
-- BAD (index not used):
SELECT * FROM employees WHERE YEAR(hire_date) = 2023;
-- GOOD (index on hire_date used):
SELECT * FROM employees WHERE hire_date BETWEEN '2023-01-01' AND '2023-12-31';

-- 3. Avoid leading wildcards
-- BAD (full table scan):
SELECT * FROM employees WHERE name LIKE '%john%';
-- GOOD (index used):
SELECT * FROM employees WHERE name LIKE 'john%';

-- 4. Use LIMIT to stop early
SELECT * FROM employees WHERE status = 'ACTIVE' ORDER BY id LIMIT 10;

-- 5. Avoid SELECT * – fetch only needed columns
SELECT id, name, salary FROM employees WHERE dept_id = 5;

-- 6. Use EXISTS instead of IN for subqueries
-- BAD:
SELECT * FROM employees WHERE dept_id IN (SELECT id FROM departments WHERE region = 'WEST');
-- GOOD:
SELECT * FROM employees e WHERE EXISTS (
    SELECT 1 FROM departments d WHERE d.id = e.dept_id AND d.region = 'WEST'
);
```

---

### 10. When Can Indexing Degrade Performance?

```sql
-- 1. Too many indexes on a write-heavy table
-- Every INSERT/UPDATE/DELETE must update ALL indexes
CREATE TABLE transactions (
    id BIGINT PRIMARY KEY,
    amount DECIMAL,
    -- ... 10 more indexes
);
-- 1M inserts/day × 10 index updates = 10M write operations

-- 2. Index on low-cardinality column
-- Only 2 values (M/F) – index barely helps, wastes space
CREATE INDEX idx_gender ON employees(gender); -- BAD
-- DB may ignore this index and do full scan anyway

-- 3. Index on small tables
-- Full scan on 100-row table is faster than B-Tree traversal overhead

-- 4. Composite index with wrong column order
CREATE INDEX idx_dept_status ON employees(dept_id, status);
-- This works: WHERE dept_id = 5 AND status = 'ACTIVE'
-- This works: WHERE dept_id = 5
-- This DOESN'T use index: WHERE status = 'ACTIVE' (skips leading column)

-- 5. Index on columns frequently updated
UPDATE employees SET last_login = NOW() WHERE id = ?;
-- If last_login is indexed → every login updates the index

-- 6. Too many NULL values
-- NULLs are not indexed in many DBs → partial index may help
CREATE INDEX idx_terminate_date ON employees(termination_date)
WHERE termination_date IS NOT NULL; -- partial index
```

---

### 11. How Do You Handle Large Tables (Millions of Records)?

```sql
-- 1. PARTITIONING – split table into physical segments
CREATE TABLE employee_audit (
    id          BIGINT,
    emp_id      BIGINT,
    action      VARCHAR(50),
    action_date DATE
)
PARTITION BY RANGE (YEAR(action_date)) (
    PARTITION p2022 VALUES LESS THAN (2023),
    PARTITION p2023 VALUES LESS THAN (2024),
    PARTITION p2024 VALUES LESS THAN (2025),
    PARTITION p_future VALUES LESS THAN MAXVALUE
);
-- Queries with WHERE action_date = '2023-...' only scan p2023 partition

-- 2. ARCHIVING – move old data to archive table
INSERT INTO employee_audit_archive
SELECT * FROM employee_audit WHERE action_date < '2022-01-01';
DELETE FROM employee_audit WHERE action_date < '2022-01-01';

-- 3. Efficient pagination (see pagination section)
-- 4. Read replicas for read-heavy workloads
-- 5. Covering indexes to avoid table lookups
-- 6. Materialized views / summary tables for aggregations

-- 7. Batch processing large updates
-- BAD: UPDATE 5M rows in one statement → locks table
UPDATE employee_audit SET archived = 1 WHERE action_date < '2022-01-01';

-- GOOD: Batch update
SET @batch_size = 10000;
REPEAT
    UPDATE employee_audit SET archived = 1
    WHERE action_date < '2022-01-01' AND archived = 0
    LIMIT @batch_size;
UNTIL ROW_COUNT() = 0 END REPEAT;
```

---

### 12. Deadlocks in DB – Detection & Resolution

**Deadlock** occurs when two transactions each hold a lock the other needs.

```sql
-- Transaction 1               Transaction 2
-- ────────────────────────    ────────────────────────
BEGIN;                         BEGIN;
UPDATE accounts                UPDATE accounts
  SET bal = bal - 500            SET bal = bal - 200
  WHERE id = 1;    ← locks R1    WHERE id = 2;    ← locks R2

UPDATE accounts                UPDATE accounts
  SET bal = bal + 500            SET bal = bal + 200
  WHERE id = 2;    ← waits R2    WHERE id = 1;    ← waits R1
                         DEADLOCK!
```

**Detection:** InnoDB auto-detects deadlocks, kills the cheaper transaction (victim), and returns error 1213.

**Prevention strategies:**
```sql
-- 1. Consistent lock ordering (always lock lower ID first)
-- Application code: always lock min(id1,id2) before max(id1,id2)

-- 2. Short transactions – hold locks for minimum time
BEGIN;
-- Fetch all needed data
-- Do all updates quickly
COMMIT; -- release locks ASAP

-- 3. Use SELECT ... FOR UPDATE to pre-declare intent
BEGIN;
SELECT * FROM accounts WHERE id IN (1, 2) FOR UPDATE; -- lock both upfront
UPDATE accounts SET balance = balance - 500 WHERE id = 1;
UPDATE accounts SET balance = balance + 500 WHERE id = 2;
COMMIT;

-- 4. Row-level locking (InnoDB) vs Table-level (MyISAM)
-- InnoDB by default uses row-level – reduces contention

-- 5. Retry on deadlock (application code)
-- Spring @Transactional + @Retryable
@Transactional
@Retryable(value = DeadlockLoserDataAccessException.class, maxAttempts = 3)
public void transferFunds(Long fromId, Long toId, BigDecimal amount) { ... }
```

---

### 13. Pagination Strategies for Large Datasets

```sql
-- Strategy 1: OFFSET-LIMIT (simple but slow for deep pages)
SELECT * FROM employees ORDER BY id LIMIT 20 OFFSET 1000000;
-- Problem: DB scans 1,000,020 rows just to return 20 → O(n)

-- Strategy 2: Keyset / Cursor-based pagination (FAST)
-- First page:
SELECT * FROM employees ORDER BY id LIMIT 20;
-- → last id returned: 20

-- Next page (pass last id as cursor):
SELECT * FROM employees WHERE id > 20 ORDER BY id LIMIT 20;
-- → last id returned: 40
-- DB uses index on id → O(log n) always, regardless of page depth!

-- Strategy 3: Keyset with composite sort key
SELECT * FROM employees
WHERE (created_at, id) > ('2024-01-15 10:30:00', 1234)
ORDER BY created_at, id
LIMIT 20;

-- Strategy 4: COUNT optimization (avoid COUNT(*) on every request)
-- Cache total count separately; only recalculate periodically
-- Or use approximate counts: SHOW TABLE STATUS LIKE 'employees'; → Rows (estimate)
```

```java
// Spring Data JPA – Slice vs Page
// Page: executes COUNT query (expensive)
Page<Employee> page = empRepo.findAll(PageRequest.of(0, 20));
long total = page.getTotalElements(); // extra COUNT query

// Slice: no COUNT query (use when total not needed)
Slice<Employee> slice = empRepo.findAll(PageRequest.of(0, 20));
boolean hasMore = slice.hasNext(); // efficient
```

---

### 14. How Do You Handle High-Concurrency DB Access?

```
Strategies (layered approach):

1. Connection Pooling (HikariCP)
   └── Reuse connections, avoid overhead

2. Read Replicas
   └── Route SELECT queries to replicas
   └── Route INSERT/UPDATE/DELETE to master

3. Caching Layer (Redis)
   └── Cache frequently-read, rarely-changed data
   └── Cache query results

4. Database Sharding
   └── Horizontal partitioning across multiple DB servers
   └── employee_id % 4 → routes to shard 0,1,2,3

5. Optimistic Locking (versioning)
   └── No actual DB lock → higher concurrency

6. CQRS (Command Query Responsibility Segregation)
   └── Separate read model (optimized for reads)
   └── Write model (optimized for writes)
```

```java
// Optimistic locking with JPA
@Entity
public class Account {
    @Id private Long id;
    private BigDecimal balance;

    @Version
    private Long version; // auto-incremented on every update
}

// Two transactions read version=5, both try to update:
// First commit: version becomes 6 ✓
// Second commit: version mismatch (expected 5, got 6) → OptimisticLockException
// Application retries the operation

// Read replica routing with Spring
@Configuration
public class DataSourceConfig {
    @Bean
    @Primary
    public DataSource routingDataSource() {
        Map<Object, Object> sources = new HashMap<>();
        sources.put("WRITE", masterDataSource());
        sources.put("READ", replicaDataSource());
        // Route based on @Transactional(readOnly = true)
    }
}
```

---

*Next: [03-jpa-hibernate.md](./03-jpa-hibernate.md)*
