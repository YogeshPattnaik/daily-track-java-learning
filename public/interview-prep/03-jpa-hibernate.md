# JPA / Hibernate – Interview Preparation

---

## MEDIUM QUESTIONS

---

### 1. Difference Between JPA and Hibernate

| Feature | JPA | Hibernate |
|---|---|---|
| Type | Specification (interface/API) | Implementation (ORM framework) |
| Package | `javax.persistence` / `jakarta.persistence` | `org.hibernate` |
| Standalone? | No – needs an implementation | Yes – works independently |
| Features | Standard subset | Hibernate-specific extras |
| Alternative implementations | EclipseLink, OpenJPA | Only Hibernate |

```java
// JPA – standard API (portable across implementations)
@Entity
@Table(name = "employees")
public class Employee {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "emp_name", nullable = false, length = 100)
    private String name;
}

// Repository using Spring Data JPA (built on JPA spec)
public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    List<Employee> findByDepartmentAndStatus(String dept, String status);
}

// Hibernate-specific feature (not in JPA spec)
@Entity
@Where(clause = "deleted = false")  // Hibernate annotation for soft delete
public class Employee { ... }

// Hibernate Session (beyond JPA EntityManager)
Session session = entityManager.unwrap(Session.class);
session.enableFilter("activeFilter").setParameter("status", "ACTIVE");
```

**Summary:** JPA is the **contract**, Hibernate is the **implementation**. Spring Boot uses Hibernate as the default JPA provider.

---

### 2. Entity Lifecycle States

```
NEW ──────────── persist() ──────────── MANAGED
 │                                         │
 │                                    flush()/commit()
 │                                         │
 └────────────────────────────────────  DATABASE
                                           │
MANAGED ──── detach()/close() ────── DETACHED
   │                                      │
   │                                  merge()
   │                                      │
   └──────────────────────────────── MANAGED
   │
   └─── remove() ──── REMOVED ──── flush() ──── DELETED FROM DB
```

```java
// 1. TRANSIENT (NEW) – object created, not associated with persistence context
Employee emp = new Employee();
emp.setName("John");
// Not tracked by Hibernate. DB doesn't know about it.

// 2. PERSISTENT (MANAGED) – associated with active Session/EntityManager
entityManager.persist(emp);        // NEW → MANAGED
Employee managed = entityManager.find(Employee.class, 1L); // also MANAGED
// Any changes to 'managed' are automatically synced to DB on flush

// 3. DETACHED – was managed, but Session closed or explicitly detached
entityManager.detach(emp);         // MANAGED → DETACHED
// or session closed
// Changes NOT tracked. Must merge() to re-attach.

// 4. REMOVED – marked for deletion
entityManager.remove(managedEmp);  // will be DELETEd on flush/commit

// Practical example
@Transactional
public void updateSalary(Long id, double newSalary) {
    Employee emp = empRepo.findById(id).orElseThrow(); // MANAGED
    emp.setSalary(newSalary); // dirty checking – no explicit save needed!
    // On @Transactional commit → Hibernate detects change → issues UPDATE
}
```

---

### 3. Lazy vs Eager Fetching

| Feature | LAZY | EAGER |
|---|---|---|
| When data loaded | On first access | Immediately with parent |
| SQL fired | On demand | JOIN query immediately |
| Default for | `@OneToMany`, `@ManyToMany` | `@ManyToOne`, `@OneToOne` |
| Risk | LazyInitializationException | N+1 or unnecessary data |

```java
@Entity
public class Department {
    @Id private Long id;
    private String name;

    @OneToMany(mappedBy = "department", fetch = FetchType.LAZY) // default
    private List<Employee> employees; // NOT loaded until accessed
}

// PROBLEM: LazyInitializationException
@Transactional
public DepartmentDTO getDetails(Long id) {
    Department dept = deptRepo.findById(id).get(); // session open
    return mapper.toDTO(dept); // ← accesses dept.getEmployees() OUTSIDE transaction
    // Session closed → LazyInitializationException!
}

// FIX 1: Access within @Transactional
@Transactional
public DepartmentDTO getDetails(Long id) {
    Department dept = deptRepo.findById(id).get();
    dept.getEmployees().size(); // trigger load while session open
    return mapper.toDTO(dept);
}

// FIX 2: Use JOIN FETCH
@Query("SELECT d FROM Department d JOIN FETCH d.employees WHERE d.id = :id")
Department findByIdWithEmployees(@Param("id") Long id);

// FIX 3: EntityGraph (preferred)
@EntityGraph(attributePaths = {"employees"})
Department findById(Long id);

// EAGER – loads employees always, even when not needed
@OneToMany(fetch = FetchType.EAGER) // avoid for collections – causes N+1
private List<Employee> employees;
```

---

### 4. What is @Transactional?

`@Transactional` wraps a method in a database transaction. Spring creates a proxy that starts a transaction before the method and commits (or rolls back) after.

```java
@Service
public class PayrollService {

    @Transactional  // starts a transaction
    public void processMonthlySalary(Long empId) {
        Employee emp = empRepo.findById(empId).orElseThrow();
        Payroll payroll = new Payroll(emp, calculateNet(emp));
        payrollRepo.save(payroll);
        ledgerService.debitSalaryAccount(payroll.getNetPay()); // same transaction
    }
    // If any exception → ROLLBACK; success → COMMIT
}

// Key attributes:
@Transactional(
    readOnly = true,           // optimization for SELECT-only (no dirty checking, no flush)
    propagation = Propagation.REQUIRED,     // join existing or create new (DEFAULT)
    isolation = Isolation.READ_COMMITTED,   // isolation level
    rollbackFor = Exception.class,          // rollback on checked exceptions too
    timeout = 30                            // rollback if takes > 30 seconds
)
public List<Employee> getActiveEmployees() { ... }
```

**Propagation types:**
```java
REQUIRED      // Use existing tx or create new (default)
REQUIRES_NEW  // Always create NEW tx (suspend existing)
NESTED        // Savepoint within existing tx
SUPPORTS      // Use existing tx or run without
NOT_SUPPORTED // Suspend tx and run without
NEVER         // Must run without tx (throw if tx exists)
MANDATORY     // Must have existing tx (throw if none)

// Real use case for REQUIRES_NEW: audit logging
@Transactional(propagation = Propagation.REQUIRES_NEW)
public void saveAuditLog(AuditLog log) {
    auditRepo.save(log);
    // Even if main transaction rollbacks, audit log is saved
}
```

**Common pitfall:**
```java
// @Transactional does NOT work for self-invocation!
@Service
public class OrderService {
    @Transactional
    public void placeOrder(Order order) {
        // ...
        sendConfirmation(order); // calls below method directly – NO proxy!
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW) // IGNORED!
    public void sendConfirmation(Order order) { ... }
}
// Fix: inject self, or move to separate bean
```

---

### 5. One-to-Many vs Many-to-Many Mapping

```java
// ONE-TO-MANY: One Department → Many Employees
@Entity
public class Department {
    @Id @GeneratedValue private Long id;
    private String name;

    @OneToMany(mappedBy = "department", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<Employee> employees = new ArrayList<>();

    // Helper method to maintain bidirectional consistency
    public void addEmployee(Employee emp) {
        employees.add(emp);
        emp.setDepartment(this);
    }
}

@Entity
public class Employee {
    @Id @GeneratedValue private Long id;
    private String name;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dept_id")
    private Department department; // owns the FK column
}

// MANY-TO-MANY: Employees ↔ Projects
@Entity
public class Employee {
    @ManyToMany
    @JoinTable(
        name = "employee_project",          // junction table
        joinColumns = @JoinColumn(name = "employee_id"),
        inverseJoinColumns = @JoinColumn(name = "project_id")
    )
    private Set<Project> projects = new HashSet<>();
}

@Entity
public class Project {
    @ManyToMany(mappedBy = "projects")  // Employee owns the relationship
    private Set<Employee> employees = new HashSet<>();
}

// Extra data on join table → use @Entity for junction
@Entity
@Table(name = "employee_project")
public class EmployeeProject {
    @EmbeddedId private EmployeeProjectId id;

    @ManyToOne @MapsId("employeeId")
    private Employee employee;

    @ManyToOne @MapsId("projectId")
    private Project project;

    private LocalDate assignedDate;  // extra field on junction table
    private String role;
}
```

---

### 6. What is Cascading?

Cascading propagates persistence operations from parent to child entities automatically.

```java
@Entity
public class Order {
    @Id @GeneratedValue private Long id;

    @OneToMany(
        mappedBy = "order",
        cascade = CascadeType.ALL,  // cascade ALL operations
        orphanRemoval = true         // remove children with no parent
    )
    private List<OrderItem> items = new ArrayList<>();
}

// CascadeType options:
// PERSIST  – persist() on parent also persists children
// MERGE    – merge() on parent also merges children
// REMOVE   – remove() on parent also removes children (careful!)
// REFRESH  – refresh() propagates
// DETACH   – detach() propagates
// ALL      – all of the above

// Example:
Order order = new Order();
order.addItem(new OrderItem("Laptop", 1, 75000.0));
order.addItem(new OrderItem("Mouse", 2, 500.0));
orderRepo.save(order); // saves Order + both OrderItems in one go (CASCADE PERSIST)

// orphanRemoval = true
order.getItems().remove(0); // removes OrderItem from DB too
orderRepo.save(order); // UPDATE + DELETE issued

// DANGEROUS: CascadeType.REMOVE on @ManyToMany
// Deleting an Employee would delete all Projects they're in!
// Rule: Use CASCADE carefully. For ManyToMany, avoid REMOVE cascade.
```

---

### 7. save() vs saveAndFlush()

```java
// In Spring Data JPA (SimpleJpaRepository internals):

// save() – persists but does NOT immediately send SQL to DB
// SQL is sent when: transaction commits OR flush is triggered
empRepo.save(employee); // entity managed, UPDATE scheduled

// saveAndFlush() – persists AND immediately sends SQL to DB
empRepo.saveAndFlush(employee); // UPDATE executed NOW (within transaction)

// When does it matter?
@Transactional
public void processAndAudit(Employee emp) {
    empRepo.save(emp);               // UPDATE scheduled, not sent yet
    String currentName = getNameFromDB(emp.getId()); // reads from DB → old value!

    empRepo.saveAndFlush(emp);       // UPDATE sent immediately
    String currentName = getNameFromDB(emp.getId()); // reads new value ✓
}

// Difference summary:
// save()         → schedule SQL → execute at flush time (end of transaction)
// saveAndFlush() → execute SQL now → visible to subsequent queries in same transaction
```

---

## HARD QUESTIONS

---

### 8. N+1 Problem – Explain with Solution

The **N+1 problem** occurs when fetching N parent entities triggers N additional queries to load each child.

```java
// SETUP:
// 1 Department has 100 Employees

// BAD – N+1 problem
List<Department> departments = deptRepo.findAll(); // 1 query
for (Department d : departments) {
    System.out.println(d.getEmployees().size()); // 1 query PER department!
    // If 50 departments → 50+1 = 51 queries!
}

// SOLUTION 1: JOIN FETCH (JPQL)
@Query("SELECT d FROM Department d JOIN FETCH d.employees")
List<Department> findAllWithEmployees();
// Generates: SELECT d.*, e.* FROM departments d JOIN employees e ON e.dept_id = d.id
// 1 query total

// SOLUTION 2: EntityGraph
@EntityGraph(attributePaths = {"employees"})
List<Department> findAll(); // Spring Data JPA method override

// SOLUTION 3: @BatchSize (lazy but batched)
@OneToMany(mappedBy = "department", fetch = FetchType.LAZY)
@BatchSize(size = 25) // loads 25 collections in one IN clause
private List<Employee> employees;
// 1 query for departments + ceil(N/25) queries for employees

// SOLUTION 4: DTO Projection (most efficient for read-only)
@Query("SELECT new com.hrms.dto.DeptEmpDTO(d.name, e.name) " +
       "FROM Department d JOIN d.employees e")
List<DeptEmpDTO> findDeptEmployees();
```

**Detection:** Enable SQL logging and count queries for a single API request.
```yaml
spring:
  jpa:
    show-sql: true
    properties:
      hibernate:
        format_sql: true
```

---

### 9. How Does Hibernate First-Level Cache Work?

The **first-level cache** (L1) is the **Persistence Context** — the `EntityManager`/`Session` itself. It's enabled by default and cannot be disabled.

```java
// Same Session/transaction: second find() uses cache, no DB query
@Transactional
public void demo() {
    Employee emp1 = empRepo.findById(1L).get(); // SELECT fired → cached
    Employee emp2 = empRepo.findById(1L).get(); // NO SQL! Returns from L1 cache

    System.out.println(emp1 == emp2); // true – same Java object!
}

// L1 cache is PER SESSION (transaction-scoped)
// Session 1: findById(1) → cache hit
// Session 2: findById(1) → new query (different session = different L1 cache)

// Cache cleared automatically when transaction ends
// Manual clear:
entityManager.clear(); // evict ALL from L1
entityManager.detach(emp); // evict specific entity

// L1 cache also enables dirty checking:
@Transactional
public void updateName(Long id, String name) {
    Employee emp = empRepo.findById(id).get(); // loaded into L1
    emp.setName(name); // change detected by L1
    // No explicit save() needed!
    // On commit: Hibernate compares current state with snapshot → generates UPDATE
}
```

---

### 10. Second-Level Cache – Pros and Cons

The **second-level cache** (L2) is shared across Sessions/transactions. It requires explicit configuration.

```java
// Enable L2 cache (Ehcache or Caffeine)
// pom.xml: hibernate-jcache + ehcache dependency

// application.yml
spring:
  jpa:
    properties:
      hibernate:
        cache:
          use_second_level_cache: true
          region.factory_class: org.hibernate.cache.jcache.JCacheRegionFactory
          use_query_cache: true

// Mark entity as cacheable
@Entity
@Cache(usage = CacheConcurrencyStrategy.READ_WRITE) // or READ_ONLY, NONSTRICT_READ_WRITE
public class Country {
    @Id private Long id;
    private String name;
    private String code;
}

// Read-only entities (master data) – best for L2 cache
@Cache(usage = CacheConcurrencyStrategy.READ_ONLY) // fastest, no locking
public class Currency { ... }
```

**Pros:**
- Dramatically reduces DB load for reference/master data (countries, currencies, roles)
- Cross-session performance boost
- Reduces latency

**Cons:**
- **Stale data risk** — cache may serve outdated data if DB updated outside Hibernate
- Memory overhead
- Cache invalidation complexity (distributed cache in microservices)
- `READ_WRITE` strategy needs locking → some concurrency overhead
- Not suitable for highly-volatile entities (orders, transactions)

**When to use L2:** Only for entities that are read frequently and rarely/never updated (lookup tables, reference data).

---

### 11. Dirty Checking Mechanism

Hibernate automatically detects and persists changes to managed entities without explicit `save()`.

```java
// How it works:
// 1. When entity loaded → Hibernate takes a SNAPSHOT (copy) of original state
// 2. On flush/commit → compares current state with snapshot
// 3. Generates UPDATE SQL for changed fields only

@Transactional
public void givePromotion(Long empId, double increment) {
    Employee emp = empRepo.findById(empId).get();
    // Hibernate stores snapshot: {id=1, name="John", salary=50000}

    emp.setSalary(emp.getSalary() + increment); // modify managed entity

    // At transaction commit:
    // Current state: {id=1, name="John", salary=55000}
    // Snapshot:      {id=1, name="John", salary=50000}
    // Diff: salary changed → generates:
    // UPDATE employees SET salary=55000 WHERE id=1
}

// Force flush before natural commit point
entityManager.flush(); // runs dirty check + executes pending SQL immediately

// Turn off dirty checking for read-heavy operations
@Transactional(readOnly = true) // no dirty checking, no snapshots → faster
public List<Employee> getAllEmployees() {
    return empRepo.findAll(); // Hibernate skips snapshot creation
}

// Selective update – only changed fields with @DynamicUpdate
@Entity
@DynamicUpdate // generates UPDATE with only changed columns
public class Employee {
    // Without: UPDATE employees SET name=?, salary=?, dept=? WHERE id=?
    // With:    UPDATE employees SET salary=? WHERE id=? (only salary changed)
}
```

---

### 12. Fetch Join vs EntityGraph

Both solve the N+1 problem but in different ways:

```java
// FETCH JOIN – JPQL-based, tight coupling to query
@Query("SELECT d FROM Department d " +
       "JOIN FETCH d.employees e " +
       "JOIN FETCH e.address " +
       "WHERE d.id = :id")
Department findByIdWithEmployeesAndAddresses(@Param("id") Long id);

// EntityGraph – declarative, reusable
// Defined on entity
@Entity
@NamedEntityGraph(
    name = "Department.withEmployees",
    attributeNodes = {
        @NamedAttributeNode(value = "employees", subgraph = "emp-address")
    },
    subgraphs = {
        @NamedSubgraph(name = "emp-address", attributeNodes = {
            @NamedAttributeNode("address")
        })
    }
)
public class Department { ... }

// Used in repository
@EntityGraph("Department.withEmployees")
Optional<Department> findById(Long id);

// Ad-hoc EntityGraph (inline)
@EntityGraph(attributePaths = {"employees", "employees.address"})
List<Department> findByRegion(String region);

// DIFFERENCE:
// Fetch Join:  SQL-specific, can apply WHERE on fetched association
//              Can cause Cartesian explosion with multiple collections
// EntityGraph: Cleaner, reusable, works with method name queries
//              Spring handles Cartesian issue with subselect loading
```

**Cartesian product issue:**
```java
// AVOID: Fetch Join on two separate collections (Cartesian explosion)
// If Department has 10 employees and 5 projects:
// JOIN FETCH employees + JOIN FETCH projects → 10 × 5 = 50 rows per dept!

// FIX: Use @BatchSize or separate queries
```

---

### 13. Optimistic vs Pessimistic Locking

| Feature | Optimistic | Pessimistic |
|---|---|---|
| Mechanism | Version check at commit | DB-level row lock |
| Conflicts | Detected at commit | Prevented upfront |
| Concurrency | High (no locks held) | Low (locks held during tx) |
| Use case | Low-conflict scenarios | High-conflict, critical sections |
| DB impact | Low | Higher (blocking) |

```java
// OPTIMISTIC LOCKING – via @Version
@Entity
public class BankAccount {
    @Id private Long id;
    private BigDecimal balance;

    @Version
    private Long version; // 0 initially, incremented each update
}

// Scenario:
// T1 reads: account{id=1, balance=1000, version=5}
// T2 reads: account{id=1, balance=1000, version=5}
// T1 updates: UPDATE ... SET balance=800, version=6 WHERE id=1 AND version=5 ✓
// T2 tries:   UPDATE ... SET balance=700, version=6 WHERE id=1 AND version=5
//             → 0 rows updated → OptimisticLockException!

@Transactional
@Retryable(value = OptimisticLockingFailureException.class, maxAttempts = 3)
public void debit(Long accountId, BigDecimal amount) {
    BankAccount account = accountRepo.findById(accountId).orElseThrow();
    account.setBalance(account.getBalance().subtract(amount));
    accountRepo.save(account); // version mismatch → retry
}

// PESSIMISTIC LOCKING – actual DB lock
@Transactional
public BankAccount lockAndRead(Long id) {
    return accountRepo.findById(id, LockModeType.PESSIMISTIC_WRITE);
    // Generates: SELECT * FROM bank_accounts WHERE id=? FOR UPDATE
    // Row is locked until transaction commits/rollbacks
}

// Spring Data JPA
public interface AccountRepository extends JpaRepository<BankAccount, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM BankAccount a WHERE a.id = :id")
    BankAccount findByIdForUpdate(@Param("id") Long id);
}
```

---

### 14. How Does Hibernate Manage Sessions Internally?

```
Session lifecycle:

Application → SessionFactory (one per app, expensive to create)
                    │
                    ↓
            Session (one per transaction, lightweight)
            ├── Persistence Context (L1 cache + entity tracking)
            ├── Transaction
            └── Connection (borrowed from pool)

1. SessionFactory created at startup (reads mappings, creates caches)
2. Session opened per request/transaction
3. Entities loaded → stored in Persistence Context
4. Dirty checking on flush
5. SQL batched and sent to DB
6. Transaction commit → SQL executed → session closes → L1 cache destroyed
```

```java
// Spring Boot auto-manages sessions via JPA
// @Transactional → Spring opens session → method runs → commits → session closes

// Session per request (Open Session in View pattern – avoid in production!)
spring.jpa.open-in-view=false  # disable OSIV

// Manual session (rarely needed)
Session session = entityManager.unwrap(Session.class);
session.setFlushMode(FlushModeType.COMMIT); // flush only on commit
session.setCacheMode(CacheMode.IGNORE);      // bypass L2 cache
```

---

### 15. When NOT to Use ORM?

```
Avoid ORM when:

1. Complex reporting queries with multiple aggregations, CTEs, Window functions
   → Native SQL is clearer and more performant

2. Bulk operations (update/delete millions of rows)
   → ORM loads entities to L1 cache first – very memory-heavy
   → Use @Modifying @Query for bulk updates/deletes

3. Stored procedures that must run in the DB
   → Use JdbcTemplate or @NamedStoredProcedureQuery

4. Read-only analytics/reporting workloads
   → Use JOOQ or Spring JDBC projections for better performance

5. High-performance microservices with simple schemas
   → JOOQ, MyBatis, or plain JDBC gives more control

6. Schema-less or NoSQL data (MongoDB, Cassandra)
   → Use Spring Data MongoDB, not JPA
```

```java
// Bulk update – use @Modifying instead of ORM
@Transactional
@Modifying
@Query("UPDATE Employee e SET e.status = 'INACTIVE' WHERE e.lastLoginDate < :date")
int deactivateOldAccounts(@Param("date") LocalDate date);
// Generates single UPDATE SQL – no entity loading!

// Complex report – use native query + DTO
@Query(value = """
    SELECT d.name as dept,
           COUNT(e.id) as headcount,
           AVG(e.salary) as avgSalary,
           MAX(e.salary) as maxSalary
    FROM departments d
    LEFT JOIN employees e ON e.dept_id = d.id
    GROUP BY d.id, d.name
    ORDER BY headcount DESC
    """, nativeQuery = true)
List<DeptSummary> getDepartmentSummary(); // projection interface
```

---

*Next: [04-spring-core-mvc.md](./04-spring-core-mvc.md)*
