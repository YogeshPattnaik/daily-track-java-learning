# Java Core & Advanced – Interview Preparation

---

## MEDIUM QUESTIONS

---

### 1. Explain OOP Principles with Real Backend Examples

Object-Oriented Programming has four core pillars:

#### Encapsulation
Bundling data and methods together and restricting direct access via access modifiers.

```java
// Bad – fields exposed directly
public class Employee {
    public double salary;
}

// Good – encapsulated with validation
public class Employee {
    private double salary;

    public double getSalary() { return salary; }

    public void setSalary(double salary) {
        if (salary < 0) throw new IllegalArgumentException("Salary cannot be negative");
        this.salary = salary;
    }
}
```

**Backend example:** A `UserService` hides password hashing logic. The controller never touches raw passwords — it just calls `userService.createUser(dto)`.

---

#### Abstraction
Hiding implementation details, exposing only what's necessary.

```java
public interface PaymentGateway {
    boolean processPayment(PaymentRequest request);
}

public class RazorpayGateway implements PaymentGateway {
    public boolean processPayment(PaymentRequest request) {
        // Razorpay-specific HTTP calls
        return true;
    }
}

public class StripeGateway implements PaymentGateway {
    public boolean processPayment(PaymentRequest request) {
        // Stripe-specific HTTP calls
        return true;
    }
}
```

**Backend example:** `PaymentService` depends on `PaymentGateway` interface — you can swap Razorpay with Stripe without touching business logic.

---

#### Inheritance
One class inherits properties/behavior from another.

```java
public abstract class BaseEntity {
    private Long id;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    // getters/setters
}

@Entity
public class Employee extends BaseEntity {
    private String name;
    private String department;
}

@Entity
public class Department extends BaseEntity {
    private String deptName;
}
```

**Backend example:** All JPA entities extend `BaseEntity` to automatically get `id`, `createdAt`, `updatedAt` fields.

---

#### Polymorphism
One interface, multiple implementations. Method behaves differently based on the object.

```java
// Runtime polymorphism
List<Notification> notifications = List.of(
    new EmailNotification(),
    new SMSNotification(),
    new PushNotification()
);

for (Notification n : notifications) {
    n.send("Your OTP is 1234"); // calls different implementation
}
```

**Backend example:** Notification service loops through notification channels — each `send()` call behaves differently.

---

### 2. Difference Between HashMap and ConcurrentHashMap

| Feature | HashMap | ConcurrentHashMap |
|---|---|---|
| Thread Safety | Not thread-safe | Thread-safe |
| Null keys | 1 null key allowed | No null keys/values |
| Performance | Faster (no locking) | Slightly slower |
| Synchronization | None | Segment/bucket level |
| Use case | Single-threaded | Multi-threaded |

```java
// HashMap – NOT safe in multi-threaded env
Map<String, Integer> map = new HashMap<>();

// ConcurrentHashMap – safe for concurrent access
Map<String, Integer> concurrentMap = new ConcurrentHashMap<>();

// Real use case: caching request counts per endpoint
ConcurrentHashMap<String, AtomicInteger> requestCount = new ConcurrentHashMap<>();
requestCount.computeIfAbsent("/api/login", k -> new AtomicInteger()).incrementAndGet();
```

**Key internals:**
- `HashMap`: uses array of Node buckets, no locking
- `ConcurrentHashMap` (Java 8+): uses CAS (Compare-And-Swap) + `synchronized` on individual buckets, not the whole map

---

### 3. == vs equals() vs hashCode()

| Operator/Method | Compares | Default behavior |
|---|---|---|
| `==` | Memory reference (address) | Same object in memory? |
| `equals()` | Logical equality | Same as `==` unless overridden |
| `hashCode()` | Integer hash of object | Based on memory address |

```java
String s1 = new String("hello");
String s2 = new String("hello");

System.out.println(s1 == s2);        // false – different objects
System.out.println(s1.equals(s2));   // true  – same content

// Contract: if a.equals(b) is true, then a.hashCode() == b.hashCode()
// The reverse is NOT guaranteed (hash collision is possible)
```

**Why it matters for HashMap:**
```java
// If you override equals() but NOT hashCode(), HashMap breaks!
public class Employee {
    private int id;

    @Override
    public boolean equals(Object o) {
        return ((Employee) o).id == this.id;
    }

    // WITHOUT hashCode override – two equal employees may end up in
    // different buckets, causing duplicate keys in HashMap!

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
```

**Rule:** Always override both `equals()` and `hashCode()` together.

---

### 4. Checked vs Unchecked Exceptions

| Type | Checked | Unchecked |
|---|---|---|
| Extends | `Exception` | `RuntimeException` |
| Compile-time check | Yes – must handle or declare | No |
| Examples | `IOException`, `SQLException` | `NullPointerException`, `IllegalArgumentException` |
| When to use | Recoverable errors | Programming bugs / unexpected states |

```java
// Checked – must be handled
public void readFile(String path) throws IOException {
    FileReader reader = new FileReader(path); // throws IOException
}

// Unchecked – no forced handling
public Employee findById(Long id) {
    return repo.findById(id)
        .orElseThrow(() -> new RuntimeException("Employee not found: " + id));
}

// Custom checked exception
public class InsufficientFundsException extends Exception {
    public InsufficientFundsException(String message) {
        super(message);
    }
}

// Custom unchecked exception (most common in Spring)
public class EmployeeNotFoundException extends RuntimeException {
    public EmployeeNotFoundException(Long id) {
        super("Employee not found with id: " + id);
    }
}
```

**Best practice in Spring Boot:** Use custom `RuntimeException` subclasses + `@ControllerAdvice` to handle them globally.

---

### 5. Immutable Objects – How to Create Them?

An immutable object's state cannot be changed after construction. `String`, `Integer`, `LocalDate` are immutable.

**Rules to create immutable class:**
1. Declare class as `final`
2. All fields `private final`
3. No setters
4. Deep copy mutable fields in constructor and getter
5. No method that modifies state

```java
public final class Money {
    private final double amount;
    private final String currency;
    private final List<String> tags; // mutable field – needs deep copy

    public Money(double amount, String currency, List<String> tags) {
        this.amount = amount;
        this.currency = currency;
        this.tags = Collections.unmodifiableList(new ArrayList<>(tags)); // defensive copy
    }

    public double getAmount() { return amount; }
    public String getCurrency() { return currency; }
    public List<String> getTags() { return tags; } // unmodifiable

    // Instead of setters, return new instance
    public Money withAmount(double newAmount) {
        return new Money(newAmount, this.currency, new ArrayList<>(this.tags));
    }
}
```

**Java 16+ Record (auto-immutable):**
```java
public record Money(double amount, String currency) {}
// Automatically: final class, private final fields, constructor, equals, hashCode, toString
```

**Why immutability matters:** Thread-safe by design, safe to share across threads without synchronization. Used in Value Objects in Domain-Driven Design.

---

### 6. Java Memory Areas (Heap, Stack, Metaspace)

```
JVM Memory Layout:
┌─────────────────────────────────────────────────────────┐
│                        HEAP                             │
│   ┌─────────────────────────┬─────────────────────────┐ │
│   │     Young Generation    │    Old Generation        │ │
│   │  ┌───────┬──────┬─────┐ │                         │ │
│   │  │ Eden  │ S0   │ S1  │ │    Long-lived objects   │ │
│   │  └───────┴──────┴─────┘ │                         │ │
│   └─────────────────────────┴─────────────────────────┘ │
├─────────────────────────────────────────────────────────┤
│                      METASPACE                          │
│         Class metadata, static fields, methods          │
├─────────────────────────────────────────────────────────┤
│     STACK (per thread)    │    PC REGISTER             │
│  Method frames, local     │    Native Method Stack      │
│  variables, references    │                             │
└─────────────────────────────────────────────────────────┘
```

| Area | Stores | Managed By | Error if full |
|---|---|---|---|
| **Heap** | Objects, instance variables | GC | `OutOfMemoryError` |
| **Stack** | Method calls, local vars, references | JVM (auto) | `StackOverflowError` |
| **Metaspace** | Class definitions, static vars | GC (since Java 8) | `OutOfMemoryError: Metaspace` |
| **PC Register** | Current instruction pointer | JVM | N/A |

```java
public void processEmployee(int empId) {          // empId → Stack
    Employee emp = new Employee("John", 50000);   // emp reference → Stack, object → Heap
    String dept = emp.getDepartment();            // dept reference → Stack, String → Heap
}
// When method returns, stack frame is popped; heap objects eligible for GC
```

**PermGen vs Metaspace:** Before Java 8, class metadata was in **PermGen** (fixed size, caused `PermGen OutOfMemoryError`). Java 8 replaced it with **Metaspace** which uses native memory and auto-grows.

---

### 7. Java 8 Features – Streams & Lambdas Use Cases

#### Lambda Expressions
```java
// Before Java 8
List<Employee> active = new ArrayList<>();
for (Employee e : employees) {
    if (e.isActive()) active.add(e);
}

// Java 8 with Lambda + Stream
List<Employee> active = employees.stream()
    .filter(e -> e.isActive())
    .collect(Collectors.toList());
```

#### Streams – Real Backend Use Cases

```java
List<Employee> employees = empRepo.findAll();

// 1. Filter + Map + Collect
List<String> activeNames = employees.stream()
    .filter(Employee::isActive)
    .map(Employee::getName)
    .sorted()
    .collect(Collectors.toList());

// 2. Group by department
Map<String, List<Employee>> byDept = employees.stream()
    .collect(Collectors.groupingBy(Employee::getDepartment));

// 3. Average salary per department
Map<String, Double> avgSalary = employees.stream()
    .collect(Collectors.groupingBy(
        Employee::getDepartment,
        Collectors.averagingDouble(Employee::getSalary)
    ));

// 4. Find highest paid employee
Optional<Employee> topPaid = employees.stream()
    .max(Comparator.comparingDouble(Employee::getSalary));

// 5. Sum of all salaries
double totalSalary = employees.stream()
    .mapToDouble(Employee::getSalary)
    .sum();

// 6. Partition active vs inactive
Map<Boolean, List<Employee>> partitioned = employees.stream()
    .collect(Collectors.partitioningBy(Employee::isActive));
```

#### Other Java 8 Features

```java
// Optional – avoid NullPointerException
Optional<Employee> emp = empRepo.findById(1L);
String name = emp.map(Employee::getName).orElse("Unknown");

// Default methods in interfaces
interface Auditable {
    default LocalDateTime getCreatedAt() { return LocalDateTime.now(); }
}

// Method References
employees.forEach(System.out::println);  // instance method ref
employees.stream().map(String::toUpperCase); // static method ref
```

---

### 8. Difference Between ArrayList and LinkedList

| Feature | ArrayList | LinkedList |
|---|---|---|
| Internal structure | Dynamic array | Doubly linked list |
| Access by index | O(1) | O(n) |
| Insert/delete at middle | O(n) – shifts elements | O(1) – just pointer change |
| Insert/delete at end | O(1) amortized | O(1) |
| Memory | Less (just data) | More (data + 2 pointers per node) |
| Cache performance | Better (contiguous) | Worse (scattered memory) |
| Implements | `List` | `List`, `Deque`, `Queue` |

```java
// Use ArrayList when: frequent random access, mostly read operations
List<Employee> employees = new ArrayList<>();
employees.get(5); // O(1) – instant

// Use LinkedList when: frequent insertions/deletions at beginning/middle
// Also useful as a Queue/Deque
Deque<Task> taskQueue = new LinkedList<>();
taskQueue.addFirst(urgentTask);  // O(1)
taskQueue.addLast(normalTask);   // O(1)
Task next = taskQueue.pollFirst(); // O(1)
```

**Real advice:** In practice, `ArrayList` is used ~95% of the time. `LinkedList` makes sense for queue/deque operations.

---

## HARD QUESTIONS

---

### 9. How Does ConcurrentHashMap Work Internally?

In **Java 8+**, `ConcurrentHashMap` uses an array of `Node` buckets with a combination of:
- **CAS (Compare-And-Swap)** for non-contended updates
- **`synchronized` on individual bucket head node** for contended updates

```
Internal Structure:
┌─────────────────────────────────────────────────────┐
│  Node[] table  (default capacity: 16)               │
│  ┌───┬───┬───┬───┬───┬───┬───┬───┬───┬───┬───┐    │
│  │ 0 │ 1 │ 2 │ 3 │ 4 │ 5 │ 6 │ 7 │ 8 │...│15 │    │
│  └─┬─┴───┴───┴─┬─┴───┴───┴───┴───┴───┴───┴───┘    │
│    │           │                                    │
│  Node          Node → Node → TreeNode(red-black)    │
│  (k,v,hash,next)   (when bucket size > 8)          │
└─────────────────────────────────────────────────────┘
```

**put() operation:**
```java
// Pseudocode of ConcurrentHashMap.put()
if (table is null) initTable(); // CAS to init

int hash = spread(key.hashCode());
int index = hash & (table.length - 1);

if (table[index] == null) {
    casTabAt(table, index, null, new Node(hash, key, value)); // CAS – no lock needed
} else {
    synchronized (table[index]) { // lock only this bucket
        // insert into linked list or tree
    }
}

if (bucket size > 8) treeifyBin(); // convert to red-black tree
```

**Key differences from Java 7:**
- Java 7 used **16 Segments** (ReentrantLock per segment)
- Java 8 uses **per-bucket locking** (finer granularity = higher concurrency)

**computeIfAbsent, merge, compute** are also atomic operations.

---

### 10. Java Memory Model and Happens-Before Relationship

The **Java Memory Model (JMM)** defines rules about when writes by one thread are visible to reads by another thread.

**The problem without JMM:**
```java
// Thread 1
flag = true;
data = 42;

// Thread 2
if (flag) {
    System.out.println(data); // May print 0! CPU/compiler can reorder
}
```

**Happens-Before (HB) guarantees visibility:**

A write **happens-before** a read if:
1. **Program order rule:** Each action in a thread happens-before subsequent actions in the same thread
2. **Monitor lock rule:** Unlock of a lock happens-before every subsequent lock of that same lock
3. **Volatile rule:** Write to a `volatile` field happens-before every subsequent read
4. **Thread start rule:** `Thread.start()` happens-before any action in the started thread
5. **Thread termination rule:** All actions in a thread happen-before `Thread.join()` returns
6. **Transitivity:** If A HB B and B HB C, then A HB C

```java
// Fix using volatile
volatile boolean flag = false;
int data = 0;

// Thread 1
data = 42;
flag = true;  // volatile write – establishes HB

// Thread 2
if (flag) {   // volatile read – sees everything before the volatile write
    System.out.println(data); // guaranteed to print 42
}
```

---

### 11. volatile vs synchronized – Real Use Cases

| Feature | `volatile` | `synchronized` |
|---|---|---|
| Visibility | Yes | Yes |
| Atomicity | No (only for single reads/writes) | Yes |
| Mutual exclusion | No | Yes |
| Performance | Faster | Slower (lock acquisition) |
| Use case | Simple flags, status fields | Compound operations |

```java
// volatile – good for status flags
public class ServerStatus {
    private volatile boolean running = true;

    public void stop() { running = false; }

    public void run() {
        while (running) { // always reads from main memory
            processRequest();
        }
    }
}

// volatile NOT enough for compound operations
private volatile int counter = 0;
counter++; // NOT atomic! Read-modify-write = 3 operations

// synchronized – needed for compound operations
public synchronized void increment() {
    counter++; // now atomic
}

// Better: use AtomicInteger
private AtomicInteger counter = new AtomicInteger(0);
counter.incrementAndGet(); // CAS – atomic without full lock

// synchronized block – minimize lock scope
public void processOrder(Order order) {
    // non-synchronized work
    validate(order);
    double total = calculate(order);

    synchronized (this) {
        // only the critical section is locked
        inventory.deduct(order);
        ledger.record(order, total);
    }
}
```

---

### 12. Thread Safety Techniques in Java

```java
// 1. Synchronized method
public synchronized void transfer(Account from, Account to, double amount) {
    from.debit(amount);
    to.credit(amount);
}

// 2. Synchronized block (finer granularity)
public void updateCache(String key, Object value) {
    synchronized (cache) {
        cache.put(key, value);
    }
}

// 3. ReentrantLock (more flexible)
private final ReentrantLock lock = new ReentrantLock();

public void process() {
    lock.lock();
    try {
        // critical section
    } finally {
        lock.unlock(); // always unlock in finally
    }
}

// 4. Atomic classes (CAS-based, no locking)
AtomicInteger requestCount = new AtomicInteger(0);
AtomicReference<String> atomicRef = new AtomicReference<>("initial");

// 5. ConcurrentCollections
ConcurrentHashMap<String, User> cache = new ConcurrentHashMap<>();
CopyOnWriteArrayList<EventListener> listeners = new CopyOnWriteArrayList<>();
BlockingQueue<Task> taskQueue = new LinkedBlockingQueue<>(100);

// 6. ThreadLocal – per-thread isolation
ThreadLocal<DatabaseConnection> connHolder = new ThreadLocal<>();
connHolder.set(getConnection());
DatabaseConnection conn = connHolder.get();
// Spring uses ThreadLocal for @Transactional connection management

// 7. Immutability – safest approach
record UserDTO(String name, String email) {} // immutable, always thread-safe
```

---

### 13. Deadlocks – Causes and Prevention

**Deadlock conditions (all 4 must hold simultaneously):**
1. **Mutual exclusion** – resource held exclusively
2. **Hold and wait** – holding one lock while waiting for another
3. **No preemption** – resources cannot be forcibly taken
4. **Circular wait** – A waits for B, B waits for A

```java
// Classic deadlock
Object lockA = new Object();
Object lockB = new Object();

// Thread 1
synchronized (lockA) {
    synchronized (lockB) { /* ... */ }
}

// Thread 2 – acquires in reverse order!
synchronized (lockB) {
    synchronized (lockA) { /* ... */ }  // DEADLOCK
}

// Prevention 1: Consistent lock ordering
// Always acquire lockA before lockB, everywhere
synchronized (lockA) {
    synchronized (lockB) { /* ... */ }
}

// Prevention 2: tryLock with timeout
ReentrantLock lock1 = new ReentrantLock();
ReentrantLock lock2 = new ReentrantLock();

boolean acquired = false;
try {
    acquired = lock1.tryLock(1, TimeUnit.SECONDS);
    if (acquired && lock2.tryLock(1, TimeUnit.SECONDS)) {
        // proceed
    } else {
        // back off and retry
    }
} finally {
    if (acquired) lock1.unlock();
}

// Prevention 3: Use higher-level constructs
// ExecutorService, ConcurrentHashMap, BlockingQueue eliminate manual locking
```

**DB deadlock prevention:** Use consistent table/row locking order; keep transactions short; use optimistic locking.

---

### 14. ExecutorService & Thread Pools – When and Why?

Creating a new `Thread` for each task is expensive. Thread pools reuse threads.

```java
// 1. Fixed thread pool – known, bounded workload
ExecutorService fixed = Executors.newFixedThreadPool(10);

// 2. Cached thread pool – short-lived, variable tasks
ExecutorService cached = Executors.newCachedThreadPool();
// Dangerous for high load – can create unlimited threads

// 3. Scheduled pool – cron-like scheduling
ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(5);
scheduler.scheduleAtFixedRate(this::sendHeartbeat, 0, 30, TimeUnit.SECONDS);

// 4. Single thread executor – sequential processing
ExecutorService single = Executors.newSingleThreadExecutor();

// 5. Custom ThreadPoolExecutor – production recommended
ExecutorService pool = new ThreadPoolExecutor(
    10,                    // corePoolSize
    50,                    // maximumPoolSize
    60L, TimeUnit.SECONDS, // keepAliveTime
    new LinkedBlockingQueue<>(200), // work queue
    new ThreadPoolExecutor.CallerRunsPolicy() // rejection policy
);

// Submitting tasks
Future<String> future = pool.submit(() -> fetchDataFromAPI());
String result = future.get(5, TimeUnit.SECONDS); // blocking get with timeout

// Proper shutdown
pool.shutdown(); // stop accepting new tasks
if (!pool.awaitTermination(60, TimeUnit.SECONDS)) {
    pool.shutdownNow(); // force stop
}
```

**Real use case in Spring Boot:**
```java
@Configuration
public class AsyncConfig {
    @Bean
    public Executor taskExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(10);
        executor.setMaxPoolSize(50);
        executor.setQueueCapacity(100);
        executor.setThreadNamePrefix("hrms-async-");
        executor.initialize();
        return executor;
    }
}

@Service
public class EmailService {
    @Async // runs in thread pool above
    public CompletableFuture<Void> sendWelcomeEmail(String email) {
        // async email sending
        return CompletableFuture.completedFuture(null);
    }
}
```

---

### 15. Garbage Collection Algorithms and Tuning Basics

**GC Process:**
1. **Minor GC** – cleans Young Generation (Eden + Survivor spaces). Fast, frequent.
2. **Major GC** – cleans Old Generation. Slow, infrequent.
3. **Full GC** – cleans entire heap. Most expensive – causes "stop-the-world" pause.

**GC Algorithms:**

| Algorithm | JVM Flag | Best For |
|---|---|---|
| Serial GC | `-XX:+UseSerialGC` | Single-core, small apps |
| Parallel GC | `-XX:+UseParallelGC` | Throughput-first apps |
| G1 GC (default Java 9+) | `-XX:+UseG1GC` | Balanced latency & throughput |
| ZGC | `-XX:+UseZGC` | Ultra-low latency (< 10ms pauses) |
| Shenandoah | `-XX:+UseShenandoahGC` | Low pause (Red Hat) |

**G1 GC Tuning:**
```bash
# Heap size
-Xms512m -Xmx2g

# G1 GC tuning
-XX:+UseG1GC
-XX:MaxGCPauseMillis=200       # target max pause
-XX:G1HeapRegionSize=16m       # region size (1-32m)
-XX:InitiatingHeapOccupancyPercent=45  # start concurrent GC at 45% heap

# Enable GC logging (Java 11+)
-Xlog:gc*:file=gc.log:time,uptime:filecount=5,filesize=20m
```

**Common GC issues:**
```java
// Memory leak – static collection that grows forever
public class CacheManager {
    private static final Map<String, byte[]> cache = new HashMap<>();
    // Never evicted → Old Gen fills up → frequent Full GC

    // Fix: use WeakHashMap or Caffeine/Ehcache with eviction
    private static final Cache<String, byte[]> cache = Caffeine.newBuilder()
        .maximumSize(1000)
        .expireAfterWrite(10, TimeUnit.MINUTES)
        .build();
}
```

---

### 16. CompletableFuture vs Future – Real Use Cases

| Feature | `Future` | `CompletableFuture` |
|---|---|---|
| Async completion | No (blocking `get()`) | Yes (callbacks) |
| Chaining | No | Yes (`thenApply`, `thenCompose`) |
| Exception handling | Try-catch on get() | `exceptionally`, `handle` |
| Combining | No | `allOf`, `anyOf` |
| Manual completion | No | `complete()`, `completeExceptionally()` |

```java
// Future – blocking, limited
ExecutorService exec = Executors.newFixedThreadPool(5);
Future<Employee> future = exec.submit(() -> empRepo.findById(1L));
Employee emp = future.get(); // BLOCKS until done

// CompletableFuture – non-blocking, composable
// 1. Simple async
CompletableFuture<Employee> cf = CompletableFuture.supplyAsync(
    () -> empRepo.findById(1L)
);

// 2. Chain transformations
CompletableFuture<EmployeeDTO> dtoFuture = cf
    .thenApply(emp -> mapper.toDTO(emp))
    .thenApply(dto -> enrichWithDepartment(dto));

// 3. Exception handling
cf.exceptionally(ex -> {
    log.error("Failed to fetch employee", ex);
    return Employee.empty();
});

// 4. Combine multiple async calls (parallel execution)
CompletableFuture<Employee> empFuture = CompletableFuture.supplyAsync(() -> empRepo.findById(id));
CompletableFuture<Department> deptFuture = CompletableFuture.supplyAsync(() -> deptRepo.findByEmpId(id));
CompletableFuture<Payroll> payrollFuture = CompletableFuture.supplyAsync(() -> payrollRepo.findByEmpId(id));

// Wait for all 3 to complete
CompletableFuture.allOf(empFuture, deptFuture, payrollFuture).thenRun(() -> {
    Employee emp = empFuture.join();
    Department dept = deptFuture.join();
    Payroll payroll = payrollFuture.join();
    buildDashboard(emp, dept, payroll);
}).get();

// 5. anyOf – first one wins
CompletableFuture.anyOf(primarySource, fallbackSource)
    .thenAccept(result -> process((Data) result));

// 6. handle – both success and failure
cf.handle((result, ex) -> {
    if (ex != null) return defaultEmployee();
    return result;
});
```

**Real use case:** Employee dashboard API calls `empService`, `payrollService`, `attendanceService` in parallel using `CompletableFuture.allOf()`, reducing total response time from 300ms (sequential) to 100ms (parallel).

---

*Next: [02-sql-database.md](./02-sql-database.md)*
