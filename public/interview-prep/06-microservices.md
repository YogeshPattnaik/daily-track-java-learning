# Microservices – Interview Preparation

---

## MEDIUM QUESTIONS

---

### 1. What is Microservices Architecture?

Microservices is an architectural style where an application is broken into **small, independent, loosely-coupled services**, each:
- Owning its own data (separate database)
- Deployable independently
- Communicating over well-defined APIs (HTTP/REST or messaging)
- Focused on a single business capability

```
HRMS Microservices Example:

┌─────────────────────────────────────────────────────────────────┐
│                         API Gateway                             │
│              (auth, routing, rate limiting)                     │
└──────┬──────────┬──────────┬────────────┬───────────────────────┘
       │          │          │            │
  ┌────▼───┐ ┌───▼────┐ ┌───▼────┐ ┌────▼────┐
  │Employee│ │Payroll │ │Leave   │ │Attendance│
  │Service │ │Service │ │Service │ │Service  │
  │(DB: emp)│ │(DB:pay)│ │(DB:lv) │ │(DB: att)│
  └────────┘ └────────┘ └────────┘ └─────────┘
       │              │
  ┌────▼───┐     ┌────▼────┐
  │Notif.  │     │Report   │
  │Service │     │Service  │
  └────────┘     └─────────┘
```

Each service is a separate Spring Boot application, deployed in its own Docker container, with its own database schema.

---

### 2. Monolith vs Microservices

| Feature | Monolith | Microservices |
|---|---|---|
| Deployment | Single unit | Independent services |
| Scaling | Scale entire app | Scale individual services |
| Technology | One stack | Polyglot |
| Development | Simple start | Complex infrastructure |
| Fault isolation | No – one bug crashes all | Yes – isolated failures |
| Data management | Shared DB | Each service owns its DB |
| Suitable for | Small teams, early stage | Large orgs, complex domains |

```
Monolith:
┌─────────────────────────────────────────┐
│ Employee + Payroll + Leave + Attendance │ ← single deployable
│ + Notification + Reporting              │
│         ↓ all share one DB              │
│    [hrms_database]                      │
└─────────────────────────────────────────┘

Problems at scale:
- Change in Leave module → redeploy entire app
- Payroll team blocked by Employee team's release
- Cannot scale only high-load module (Attendance)
- Single DB becomes bottleneck
```

**When to use Monolith:** Starting a product, small team (< 10 devs), MVP phase.
**When to migrate to Microservices:** Team > 20, multiple independent release trains, clear domain boundaries.

---

### 3. Common Challenges in Microservices

```
1. DISTRIBUTED SYSTEM COMPLEXITY
   - Network calls can fail, timeout, be slow
   - Partial failures are possible
   Solution: Circuit breakers, retries, timeouts

2. DATA CONSISTENCY
   - No shared database → no ACID across services
   - Employee deleted but Payroll still references it
   Solution: Saga pattern, eventual consistency

3. SERVICE DISCOVERY
   - Services start/stop, IPs change dynamically
   Solution: Eureka, Consul, Kubernetes DNS

4. DISTRIBUTED TRACING
   - Request spans 5 services → which one is slow?
   Solution: OpenTelemetry, Zipkin, Jaeger, Sleuth

5. SECURITY
   - Each service must authenticate/authorize
   Solution: JWT tokens, OAuth2, API Gateway

6. TESTING
   - Need all services running for integration tests
   Solution: Contract testing (Pact), test containers

7. OPERATIONAL OVERHEAD
   - 10 services = 10 deployment pipelines, 10 configs
   Solution: Kubernetes, Helm, ArgoCD

8. INTER-SERVICE COMMUNICATION
   - Synchronous (REST) adds latency
   - Asynchronous (Kafka) adds complexity
```

---

### 4. Inter-Service Communication Methods

```java
// 1. Synchronous REST (HTTP)
// Good for: real-time data, immediate response needed
@Service
public class PayrollService {
    @Autowired private RestTemplate restTemplate;
    // OR
    @Autowired private EmployeeServiceClient employeeClient; // Feign

    @GetMapping
    public PayslipDTO generatePayslip(Long empId) {
        // Calls Employee Service synchronously
        Employee emp = employeeClient.findById(empId);
        return calculate(emp);
    }
}

// Feign Client (declarative REST client)
@FeignClient(name = "employee-service", url = "${employee.service.url}")
public interface EmployeeServiceClient {
    @GetMapping("/api/employees/{id}")
    Employee findById(@PathVariable Long id);
}

// 2. Asynchronous Messaging (Kafka/RabbitMQ)
// Good for: decoupled events, high throughput, no immediate response needed
@Service
public class EmployeeService {
    @Autowired private KafkaTemplate<String, EmployeeEvent> kafkaTemplate;

    public Employee onboard(EmployeeDTO dto) {
        Employee emp = save(dto);
        // Fire event – don't wait for notification/payroll to respond
        kafkaTemplate.send("employee.onboarded", new EmployeeOnboardedEvent(emp));
        return emp;
    }
}

// 3. gRPC – high performance binary protocol
// Good for: internal services, high throughput, strict contracts
// Uses Protocol Buffers (protobuf) for serialization

// 4. GraphQL – when clients need flexible queries across services
```

---

### 5. API Gateway – Why Needed?

```
Without API Gateway (client calls each service directly):
Client → Employee Service (port 8081)
Client → Payroll Service  (port 8082)
Client → Leave Service    (port 8083)
Problems: Auth in every service, CORS in every service,
          client knows internal topology

With API Gateway (single entry point):
Client → API Gateway → routes to appropriate service
         ↑ Does: auth, rate limiting, SSL termination,
                 logging, request transformation, CORS
```

```java
// Spring Cloud Gateway configuration
@Configuration
public class GatewayConfig {

    @Bean
    public RouteLocator routes(RouteLocatorBuilder builder) {
        return builder.routes()
            .route("employee-service", r -> r
                .path("/api/employees/**")
                .filters(f -> f
                    .stripPrefix(1)
                    .addRequestHeader("X-Gateway-Request", "true")
                    .circuitBreaker(c -> c.setName("employee-cb").setFallbackUri("forward:/fallback"))
                )
                .uri("lb://employee-service") // lb = load balanced
            )
            .route("payroll-service", r -> r
                .path("/api/payroll/**")
                .filters(f -> f.requestRateLimiter(rl -> rl
                    .setRateLimiter(redisRateLimiter())
                    .setKeyResolver(userKeyResolver())
                ))
                .uri("lb://payroll-service")
            )
            .build();
    }
}

// Global JWT auth filter
@Component
public class AuthFilter implements GlobalFilter {
    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String token = exchange.getRequest().getHeaders().getFirst("Authorization");
        if (!jwtUtil.isValid(token)) {
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }
        return chain.filter(exchange);
    }
}
```

---

### 6. Service Discovery Basics

```
Problem: Service A needs to call Service B.
         Service B's IP changes (auto-scaling, restarts).
         How does A find B?

Solution: Service Registry (Eureka / Consul / K8s DNS)

Flow:
1. Service B starts → registers with Eureka (name: "payment-service", ip: 10.0.1.5:8080)
2. Service B sends heartbeats every 30s
3. Service A asks Eureka: "where is payment-service?"
4. Eureka returns: 10.0.1.5:8080 (or multiple instances for load balancing)
5. Service A calls 10.0.1.5:8080
```

```yaml
# Eureka Server
spring:
  application:
    name: eureka-server
eureka:
  client:
    register-with-eureka: false
    fetch-registry: false

# Service registering with Eureka
spring:
  application:
    name: employee-service
eureka:
  client:
    service-url:
      defaultZone: http://eureka-server:8761/eureka
  instance:
    prefer-ip-address: true
    health-check-url-path: /actuator/health
```

**Kubernetes alternative:** Services discovered via DNS (e.g., `employee-service.default.svc.cluster.local`). In K8s, you often don't need Eureka.

---

## HARD QUESTIONS

---

### 7. Distributed Transactions – How Do You Handle Them?

In microservices, a single business operation spans multiple services with separate databases — you can't use a single ACID transaction.

```
Problem: Book a flight
1. Reserve seat in Flight Service (DB1)
2. Deduct payment in Payment Service (DB2)
3. Send confirmation in Notification Service (DB3)

If step 2 fails, step 1 must be undone.
Traditional 2PC (two-phase commit) doesn't work well at scale.
```

**Solution 1: Saga Pattern** (see next question)

**Solution 2: Outbox Pattern**
```java
// Within one transaction: save order + save event in outbox
@Transactional
public Order placeOrder(OrderRequest req) {
    Order order = orderRepo.save(new Order(req));

    // Outbox: transactional event stored in SAME DB
    outboxRepo.save(new OutboxEvent("ORDER_PLACED", toJson(order)));

    return order; // both saved atomically
}

// Separate process (Debezium CDC or scheduled job) reads outbox and publishes to Kafka
@Scheduled(fixedDelay = 1000)
public void publishOutboxEvents() {
    List<OutboxEvent> pending = outboxRepo.findByStatus("PENDING");
    for (OutboxEvent event : pending) {
        kafkaTemplate.send(event.getTopic(), event.getPayload());
        outboxRepo.markPublished(event.getId());
    }
}
```

---

### 8. Saga Pattern – Orchestration vs Choreography

**Saga:** A sequence of local transactions where each service publishes events to trigger the next step. Compensating transactions handle rollbacks.

#### Choreography (Event-driven)
```
EmployeeService → publishes "EmployeeOnboarded"
    └─→ PayrollService subscribes → creates payroll account → publishes "PayrollCreated"
            └─→ ITService subscribes → creates credentials → publishes "ITSetupComplete"
                    └─→ NotificationService → sends welcome email

If PayrollService fails → publishes "PayrollCreationFailed"
    ← EmployeeService subscribes → compensates (marks onboarding failed)

Pros: Simple, no central coordinator
Cons: Hard to track overall flow, event chains are hard to debug
```

#### Orchestration (Centralized)
```java
// Saga Orchestrator controls the flow
@Component
public class EmployeeOnboardingSaga {

    public void execute(Employee emp) {
        // Step 1: Create payroll account
        try {
            payrollService.createAccount(emp);
        } catch (Exception e) {
            compensate(emp); return;
        }

        // Step 2: Setup IT credentials
        try {
            itService.createCredentials(emp);
        } catch (Exception e) {
            payrollService.deleteAccount(emp); // compensate step 1
            compensate(emp); return;
        }

        // Step 3: Send welcome email
        notificationService.sendWelcome(emp);
    }

    private void compensate(Employee emp) {
        emp.setOnboardingStatus("FAILED");
        empRepo.save(emp);
    }
}

// Axon Framework / Eventuate for production saga orchestration
@Saga
public class OrderSaga {
    @StartSaga
    @SagaEventHandler(associationProperty = "orderId")
    public void on(OrderCreatedEvent event) {
        // trigger payment
        commandGateway.send(new ReservePaymentCommand(event.getOrderId(), event.getAmount()));
    }

    @SagaEventHandler(associationProperty = "orderId")
    public void on(PaymentReservedEvent event) {
        // trigger inventory
    }

    @EndSaga
    @SagaEventHandler(associationProperty = "orderId")
    public void on(OrderFulfilledEvent event) {
        // done
    }
}
```

---

### 9. Circuit Breaker Pattern – When and Why?

```
Problem: Service A calls Service B.
         Service B is slow/down.
         All of A's threads blocked waiting → A also goes down (cascading failure)

Circuit Breaker:
CLOSED  → normal operation, calls pass through
OPEN    → Service B failing → block all calls immediately, return fallback
HALF-OPEN → test if B recovered → allow one call → if success → CLOSED; if fail → OPEN
```

```java
// Resilience4j Circuit Breaker
@CircuitBreaker(name = "paymentService", fallbackMethod = "paymentFallback")
@Retry(name = "paymentService")
@TimeLimiter(name = "paymentService")
public CompletableFuture<PaymentResponse> processPayment(PaymentRequest req) {
    return CompletableFuture.supplyAsync(() -> paymentClient.process(req));
}

public CompletableFuture<PaymentResponse> paymentFallback(
        PaymentRequest req, Exception ex) {
    log.error("Payment service unavailable: {}", ex.getMessage());
    // Return cached response or pending status
    return CompletableFuture.completedFuture(
        PaymentResponse.pending(req.getOrderId())
    );
}

// application.yml configuration
resilience4j:
  circuitbreaker:
    instances:
      paymentService:
        slidingWindowSize: 10          # evaluate last 10 calls
        failureRateThreshold: 50       # open if 50% fail
        waitDurationInOpenState: 30s   # stay open for 30s
        permittedNumberOfCallsInHalfOpenState: 3
  retry:
    instances:
      paymentService:
        maxAttempts: 3
        waitDuration: 500ms
        retryExceptions:
          - java.net.ConnectException
          - java.util.concurrent.TimeoutException
  timelimiter:
    instances:
      paymentService:
        timeoutDuration: 3s
```

---

### 10. Idempotency in APIs

An **idempotent** API can be called multiple times with the same result. Critical for payment and order APIs where network retries can cause duplicate operations.

```java
// Client sends Idempotency-Key header
POST /api/payments
Idempotency-Key: a47bc2d1-3f8e-4b2a-9c12-e83d24f51234
{ "orderId": 100, "amount": 5000 }

// Implementation:
@PostMapping("/payments")
public ResponseEntity<PaymentResponse> processPayment(
        @RequestHeader("Idempotency-Key") String idempotencyKey,
        @RequestBody PaymentRequest req) {

    // Check if we've processed this key before
    Optional<PaymentResponse> cached = idempotencyStore.get(idempotencyKey);
    if (cached.isPresent()) {
        return ResponseEntity.ok(cached.get()); // return same response
    }

    // Process new payment
    PaymentResponse response = paymentService.process(req);

    // Store result with key (TTL: 24 hours)
    idempotencyStore.put(idempotencyKey, response, Duration.ofHours(24));

    return ResponseEntity.status(201).body(response);
}

// Redis-backed idempotency store
@Service
public class IdempotencyStore {
    @Autowired private StringRedisTemplate redis;

    public void put(String key, Object response, Duration ttl) {
        redis.opsForValue().set("idempotency:" + key, toJson(response), ttl);
    }

    public Optional<PaymentResponse> get(String key) {
        String json = redis.opsForValue().get("idempotency:" + key);
        return Optional.ofNullable(json).map(j -> fromJson(j, PaymentResponse.class));
    }
}
```

---

### 11. Data Consistency Strategies

```
CAP: Consistency + Availability + Partition-tolerance
     (pick 2; network partitions always happen → choose C or A)

STRATEGIES:

1. EVENTUAL CONSISTENCY (most common in microservices)
   - Services update their own data, publish events
   - Other services catch up asynchronously
   - System is "consistent enough" after a delay
   - Use: inventory updates, recommendation engines

2. STRONG CONSISTENCY (when needed)
   - Use synchronous calls + distributed locks
   - Or: keep strongly-consistent data in ONE service
   - Use: financial balances, seat reservations

3. SAGA PATTERN (for multi-service transactions)
   - See Saga question above

4. OUTBOX PATTERN (guaranteed event delivery)
   - See Distributed Transactions question above

5. CQRS (Command Query Responsibility Segregation)
   - Write model: handles commands (updates)
   - Read model: separate, optimized for reads (may lag slightly)
```

---

### 12. Versioning Strategies for Microservices

```java
// 1. URL versioning (most common, visible)
@RequestMapping("/api/v1/employees")
public class EmployeeV1Controller { ... }

@RequestMapping("/api/v2/employees")
public class EmployeeV2Controller { ... }
// Simple, cache-friendly
// Cons: URL proliferation

// 2. Header versioning
@GetMapping("/api/employees")
public ResponseEntity<?> getEmployee(
        @RequestHeader(value = "API-Version", defaultValue = "1") int version) {
    if (version == 2) return ResponseEntity.ok(v2Mapper.toDTO(emp));
    return ResponseEntity.ok(v1Mapper.toDTO(emp));
}
// Cleaner URLs
// Cons: not visible, harder to test in browser

// 3. Media type versioning (Content Negotiation)
@GetMapping(value = "/employees/{id}",
            produces = "application/vnd.hrms.v2+json")
public EmployeeV2DTO getEmployeeV2(@PathVariable Long id) { ... }

// 4. Deprecation strategy
// Keep v1 running for transition period
// Return: Deprecation: true header, Sunset: date header
@GetMapping("/api/v1/employees")
public ResponseEntity<List<EmployeeV1DTO>> getEmployeesV1() {
    return ResponseEntity.ok()
        .header("Deprecation", "true")
        .header("Sunset", "2025-01-01")
        .header("Link", "/api/v2/employees")
        .body(service.getAllV1());
}
```

---

### 13. CAP Theorem in Real Systems

```
CAP Theorem: A distributed system can guarantee at most 2 of 3:
C – Consistency    (every read gets the latest write)
A – Availability   (every request gets a response)
P – Partition Tolerance (system works despite network splits)

Network partitions WILL happen → must choose C or A when partition occurs.

REAL SYSTEMS:

CP (Consistency + Partition Tolerance):
- Zookeeper, HBase, MongoDB (strong mode)
- Banking: choose consistency → accept some requests fail during partition
- "Sorry, service unavailable" is better than wrong balance

AP (Availability + Partition Tolerance):
- Cassandra, CouchDB, DynamoDB, Kafka
- Social media: show cached data (may be slightly stale)
- Netflix, Amazon Shopping Cart – always available, eventually consistent

CA (Consistency + Availability) – only for single-node:
- Traditional RDBMS (MySQL, PostgreSQL) on single server
- Not truly distributed

PRACTICAL APPROACH:
Use CP for: financial data, inventory levels, auth tokens
Use AP for: user profiles, product catalog, recommendations, logs
```

---

### 14. Designing Microservices for Banking Systems

```
Banking Microservices:

┌──────────────────────────────────────────────────────────────────┐
│                     API Gateway (Kong/NGINX)                     │
│  - TLS termination, rate limiting, auth, logging                 │
└────────┬───────────┬──────────┬──────────┬──────────────────────┘
         │           │          │          │
    ┌────▼───┐  ┌────▼───┐ ┌───▼────┐ ┌───▼────┐
    │Account │  │Payment │ │Loan    │ │Notif.  │
    │Service │  │Service │ │Service │ │Service │
    │(CP)    │  │(CP)    │ │(CP)    │ │(AP)    │
    └────┬───┘  └────┬───┘ └───┬────┘ └────────┘
         │           │         │
    ┌────▼───┐  ┌────▼───┐ ┌───▼────┐
    │Account │  │Payment │ │Loan DB │
    │DB      │  │DB      │ │        │
    └────────┘  └────────┘ └────────┘

Design decisions:
1. CONSISTENCY first for financial data (CP)
2. Idempotent payment APIs (prevent duplicate charges)
3. Optimistic locking on account balances
4. Outbox pattern for audit trail
5. Event sourcing for complete transaction history
6. Separate read replicas for reporting
7. Encryption at rest + in transit (AES-256, TLS 1.3)
8. PCI-DSS compliance for card data
9. Zero-trust security between services (mTLS)
10. Dedicated fraud detection service (ML-based, async)
```

---

*Next: [07-restful-web-services.md](./07-restful-web-services.md)*
