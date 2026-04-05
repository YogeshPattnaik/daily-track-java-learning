# Scenario / System Design – Interview Preparation

---

## 1. Design a Loan Origination System (LOS) Backend

### Requirements
- Customers apply for loans
- Multi-step approval workflow (credit check, risk assessment, officer approval)
- Document upload and verification
- Status tracking throughout

### Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                           API Gateway                               │
└──────────┬─────────────┬──────────────┬──────────────┬─────────────┘
           │             │              │              │
    ┌──────▼──────┐ ┌────▼────┐ ┌──────▼──────┐ ┌────▼────────┐
    │  Application│ │Document │ │  Workflow   │ │Notification │
    │  Service    │ │Service  │ │  Service    │ │  Service    │
    └──────┬──────┘ └────┬────┘ └──────┬──────┘ └─────────────┘
           │             │              │
    ┌──────▼─────────────▼──────────────▼──────┐
    │              Kafka Event Bus              │
    └──────────────────────────────────────────┘
           │                    │
    ┌──────▼──────┐      ┌──────▼──────┐
    │Credit Bureau│      │Risk Engine  │
    │ Integration │      │(ML Model)   │
    └─────────────┘      └─────────────┘
```

### Database Schema

```sql
CREATE TABLE loan_applications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id     BIGINT NOT NULL,
    loan_type       ENUM('HOME', 'PERSONAL', 'AUTO', 'BUSINESS'),
    amount_requested DECIMAL(15,2) NOT NULL,
    tenure_months   INT NOT NULL,
    status          ENUM('DRAFT','SUBMITTED','CREDIT_CHECK','RISK_ASSESSMENT',
                         'OFFICER_REVIEW','APPROVED','REJECTED','DISBURSED'),
    current_step    VARCHAR(50),
    created_at      TIMESTAMP DEFAULT NOW(),
    updated_at      TIMESTAMP,
    submitted_at    TIMESTAMP,
    decision_at     TIMESTAMP,
    INDEX idx_customer (customer_id),
    INDEX idx_status (status),
    INDEX idx_created (created_at)
);

CREATE TABLE loan_workflow_steps (
    id              BIGINT PRIMARY KEY AUTO_INCREMENT,
    application_id  UUID NOT NULL,
    step_name       VARCHAR(50),
    status          ENUM('PENDING','IN_PROGRESS','COMPLETED','FAILED','SKIPPED'),
    assigned_to     BIGINT,          -- loan officer user id
    started_at      TIMESTAMP,
    completed_at    TIMESTAMP,
    notes           TEXT,
    FOREIGN KEY (application_id) REFERENCES loan_applications(id)
);

CREATE TABLE documents (
    id              UUID PRIMARY KEY,
    application_id  UUID NOT NULL,
    doc_type        ENUM('AADHAAR','PAN','SALARY_SLIP','BANK_STATEMENT','FORM16'),
    s3_key          VARCHAR(500),
    verified        BOOLEAN DEFAULT FALSE,
    verified_by     BIGINT,
    uploaded_at     TIMESTAMP
);
```

### Core Services

```java
// Application Service – handles submission and state machine
@Service
@Transactional
public class LoanApplicationService {
    @Autowired private LoanApplicationRepo loanRepo;
    @Autowired private KafkaTemplate<String, LoanEvent> kafkaTemplate;

    public LoanApplication submit(LoanApplicationRequest req, Long customerId) {
        LoanApplication app = new LoanApplication();
        app.setCustomerId(customerId);
        app.setAmount(req.getAmount());
        app.setStatus(Status.SUBMITTED);

        // Idempotency: check if customer already has pending application
        if (loanRepo.existsByCustomerIdAndStatusIn(customerId,
                List.of(Status.SUBMITTED, Status.CREDIT_CHECK, Status.OFFICER_REVIEW))) {
            throw new DuplicateApplicationException("Active application exists");
        }

        app = loanRepo.save(app);

        // Trigger async workflow via Kafka
        kafkaTemplate.send("loan.submitted",
            app.getId().toString(),
            new LoanSubmittedEvent(app.getId(), customerId, req.getAmount())
        );

        return app;
    }

    // State machine transition
    public void transition(UUID appId, Status newStatus, String notes) {
        LoanApplication app = loanRepo.findByIdForUpdate(appId); // pessimistic lock
        validateTransition(app.getStatus(), newStatus); // state machine rules
        app.setStatus(newStatus);
        app.setUpdatedAt(LocalDateTime.now());
        loanRepo.save(app);
        kafkaTemplate.send("loan.status.changed", new LoanStatusChangedEvent(appId, newStatus));
    }

    private void validateTransition(Status current, Status next) {
        Map<Status, Set<Status>> allowed = Map.of(
            Status.SUBMITTED,   Set.of(Status.CREDIT_CHECK),
            Status.CREDIT_CHECK, Set.of(Status.RISK_ASSESSMENT, Status.REJECTED),
            Status.RISK_ASSESSMENT, Set.of(Status.OFFICER_REVIEW, Status.REJECTED),
            Status.OFFICER_REVIEW, Set.of(Status.APPROVED, Status.REJECTED),
            Status.APPROVED,    Set.of(Status.DISBURSED)
        );
        if (!allowed.getOrDefault(current, Set.of()).contains(next)) {
            throw new InvalidStatusTransitionException(current + " → " + next);
        }
    }
}
```

---

## 2. Design a High-Traffic Booking System

### Requirements (Movie/Flight booking)
- 10,000 concurrent users booking seats
- No double booking
- Payment integration
- Seat availability in real-time

### Architecture

```
READ PATH (seat availability – high frequency):
User → CDN → API → Redis Cache → (miss) → DB Read Replica

WRITE PATH (booking – concurrency-critical):
User → API → Reserve Seat (optimistic lock) → Payment → Confirm

┌──────────────────────────────────────────────────────────┐
│                    Load Balancer (ALB)                   │
└────────────────────────────────────────────────────────────┘
                           │
┌──────────────────────────┼────────────────────────────────┐
│         Booking Service (stateless, 10 instances)        │
└──────────────────────────┬────────────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
  ┌─────▼─────┐    ┌───────▼──────┐    ┌─────▼─────┐
  │  Redis    │    │   MySQL DB   │    │  Kafka    │
  │(seat lock)│    │(bookings)    │    │(payment   │
  │(30s TTL)  │    │(read replica)│    │ events)   │
  └───────────┘    └──────────────┘    └───────────┘
```

### Seat Reservation Flow

```java
@Service
public class BookingService {
    @Autowired private RedisTemplate<String, String> redis;
    @Autowired private SeatRepository seatRepo;
    @Autowired private KafkaTemplate<String, BookingEvent> kafka;

    // STEP 1: Temporary hold (prevents double-booking during payment)
    public BookingHold holdSeat(Long showId, Long seatId, Long userId) {
        String lockKey = "seat_lock:" + showId + ":" + seatId;

        // Atomic Redis lock – only one user can hold this seat
        Boolean locked = redis.opsForValue()
            .setIfAbsent(lockKey, userId.toString(), Duration.ofSeconds(600)); // 10 min

        if (!Boolean.TRUE.equals(locked)) {
            String holder = redis.opsForValue().get(lockKey);
            throw new SeatAlreadyHeldException("Seat held by user: " + holder);
        }

        // Create pending booking in DB
        Booking booking = bookingRepo.save(new Booking(showId, seatId, userId, Status.PENDING));
        return new BookingHold(booking.getId(), lockKey, LocalDateTime.now().plusMinutes(10));
    }

    // STEP 2: Confirm after payment
    @Transactional
    public Booking confirmBooking(UUID bookingId, String paymentId) {
        Booking booking = bookingRepo.findById(bookingId).orElseThrow();

        // Verify hold still valid
        String lockKey = "seat_lock:" + booking.getShowId() + ":" + booking.getSeatId();
        if (!booking.getUserId().toString().equals(redis.opsForValue().get(lockKey))) {
            throw new HoldExpiredException("Booking hold expired");
        }

        // Confirm in DB with optimistic lock
        Seat seat = seatRepo.findById(booking.getSeatId(), LockModeType.OPTIMISTIC);
        if (seat.getStatus() != SeatStatus.AVAILABLE) {
            throw new SeatUnavailableException("Seat already booked");
        }
        seat.setStatus(SeatStatus.BOOKED);
        seat.setBookingId(bookingId);
        seatRepo.save(seat);

        booking.setStatus(Status.CONFIRMED);
        booking.setPaymentId(paymentId);
        bookingRepo.save(booking);

        // Release lock (seat now booked in DB, no longer need Redis lock)
        redis.delete(lockKey);

        // Async: send ticket email, update analytics
        kafka.send("booking.confirmed", new BookingConfirmedEvent(booking));

        return booking;
    }
}
```

---

## 3. Design Authentication & RBAC System

### Architecture

```java
// JWT-based auth + Role-Based Access Control

// ENTITIES:
// User (id, username, email, passwordHash, status)
// Role (id, name, description) → ADMIN, HR_MANAGER, EMPLOYEE, PAYROLL_OFFICER
// Permission (id, resource, action) → EMPLOYEE:READ, EMPLOYEE:WRITE, PAYROLL:APPROVE
// RolePermission (role_id, permission_id)
// UserRole (user_id, role_id, scope) → scope: null=global, deptId=department-level

// Authentication endpoint
@PostMapping("/auth/login")
@RateLimiter(name = "loginEndpoint")
public ResponseEntity<AuthResponse> login(@RequestBody @Valid LoginRequest req) {
    // 1. Find user
    User user = userRepo.findByUsername(req.getUsername())
        .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));

    // 2. Verify password
    if (!passwordEncoder.matches(req.getPassword(), user.getPasswordHash())) {
        auditLog.failedLogin(req.getUsername(), req.getIpAddress());
        throw new BadCredentialsException("Invalid credentials");
    }

    // 3. Check account status
    if (user.getStatus() == UserStatus.LOCKED) throw new AccountLockedException();

    // 4. Load permissions
    Set<String> permissions = permissionService.getPermissions(user.getId());

    // 5. Generate JWT
    String accessToken = jwtService.generateAccessToken(user, permissions);
    String refreshToken = jwtService.generateRefreshToken(user);

    // Store refresh token in Redis (revocable)
    redis.opsForValue().set("refresh:" + user.getId(), refreshToken, Duration.ofDays(7));

    auditLog.successfulLogin(user.getId());
    return ResponseEntity.ok(new AuthResponse(accessToken, refreshToken, permissions));
}

// JWT contains: sub=userId, roles=[HR_MANAGER], perms=[EMPLOYEE:READ,PAYROLL:VIEW], exp=...

// Permission checking with AOP
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface RequiresPermission {
    String value();
    String scope() default "GLOBAL";
}

@Aspect
@Component
public class PermissionAspect {
    @Before("@annotation(perm)")
    public void checkPermission(RequiresPermission perm) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (!hasPermission(auth, perm.value())) {
            throw new AccessDeniedException("Required permission: " + perm.value());
        }
    }
}

// Usage:
@RequiresPermission("PAYROLL:APPROVE")
public void approveSalary(Long salaryId) { ... }

@RequiresPermission("EMPLOYEE:WRITE")
public Employee updateEmployee(Long id, EmployeeDTO dto) { ... }
```

---

## 4. Handle System Failure During Payment Processing

### The Problem
Transaction partial completion: money debited but order not confirmed.

### Solution Design

```java
// PATTERN: Outbox + Saga with compensation

@Service
public class PaymentService {

    @Transactional
    public PaymentResult processPayment(PaymentRequest req) {
        // IDEMPOTENCY CHECK FIRST
        Optional<PaymentResult> cached = idempotencyStore.get(req.getIdempotencyKey());
        if (cached.isPresent()) return cached.get();

        // 1. Reserve amount (hold in DB, don't charge yet)
        PaymentReservation reservation = new PaymentReservation(req);
        reservation.setStatus(ReservationStatus.RESERVED);
        reservationRepo.save(reservation);

        // 2. Store outbox event (atomic with reservation)
        outboxRepo.save(new OutboxEvent("payment.reserved", toJson(reservation)));

        return PaymentResult.reserved(reservation.getId());
    }

    // Called by Saga orchestrator after order confirmation
    @Transactional
    public void capturePayment(UUID reservationId) {
        PaymentReservation res = reservationRepo.findById(reservationId).orElseThrow();
        if (res.getStatus() != ReservationStatus.RESERVED) {
            throw new IllegalStateException("Cannot capture: " + res.getStatus());
        }

        // Call payment gateway
        GatewayResponse response = paymentGateway.capture(res.getGatewayToken());
        if (response.isSuccess()) {
            res.setStatus(ReservationStatus.CAPTURED);
            res.setTransactionId(response.getTransactionId());
            outboxRepo.save(new OutboxEvent("payment.captured", toJson(res)));
        } else {
            res.setStatus(ReservationStatus.FAILED);
            outboxRepo.save(new OutboxEvent("payment.failed", toJson(res)));
        }
        reservationRepo.save(res);
    }

    // Compensation – if order fails after payment captured
    @Transactional
    public void refundPayment(UUID reservationId, String reason) {
        PaymentReservation res = reservationRepo.findByIdForUpdate(reservationId);
        if (res.getStatus() == ReservationStatus.CAPTURED) {
            GatewayResponse refund = paymentGateway.refund(res.getTransactionId());
            res.setStatus(ReservationStatus.REFUNDED);
            outboxRepo.save(new OutboxEvent("payment.refunded", toJson(res)));
            reservationRepo.save(res);
        }
    }
}

// Outbox publisher (Debezium CDC or scheduled)
@Scheduled(fixedDelay = 1000)
@Transactional
public void publishOutboxEvents() {
    List<OutboxEvent> pending = outboxRepo.findTop50ByStatusOrderByCreatedAtAsc("PENDING");
    for (OutboxEvent event : pending) {
        try {
            kafkaTemplate.send(event.getTopic(), event.getPayload()).get(5, TimeUnit.SECONDS);
            event.setStatus("PUBLISHED");
        } catch (Exception e) {
            event.setRetryCount(event.getRetryCount() + 1);
            if (event.getRetryCount() > 5) event.setStatus("DEAD_LETTER");
        }
        outboxRepo.save(event);
    }
}
```

---

## 5. Debug a Production Issue with Minimal Logs

### Systematic Approach

```
STEP 1: Understand the impact
- When did it start? (deployment correlation?)
- Which users/endpoints affected?
- Error rate? (5xx spike or specific errors)
- Latency increase or hard failure?

STEP 2: Use available observability
Even with minimal logs, you have:
- HTTP access logs (status codes, latency, endpoint)
- JVM metrics (heap, threads, GC pressure)
- DB metrics (connections, query time)
- Kafka lag (if event-driven)

STEP 3: Correlate with changes
git log --since="2 hours ago" --oneline  # what deployed recently?
kubectl rollout history deployment/hrms-api  # which pod version?

STEP 4: Enable dynamic logging at runtime
# Spring Actuator – change log level without restart
curl -X POST http://app:8081/actuator/loggers/com.hrms.service \
     -H "Content-Type: application/json" \
     -d '{"configuredLevel":"DEBUG"}'

# Now reproduce the issue to capture debug logs
# Revert when done:
curl -X POST http://app:8081/actuator/loggers/com.hrms.service \
     -d '{"configuredLevel":"INFO"}'

STEP 5: Structured log analysis
# CloudWatch Insights query:
fields @timestamp, endpoint, statusCode, duration, userId
| filter statusCode >= 500
| stats count() as errors, avg(duration) as avgDuration by endpoint
| sort errors desc

STEP 6: Thread dump for stuck threads
curl http://app:8081/actuator/threaddump | grep -A 10 "BLOCKED"
# BLOCKED threads usually mean: deadlock, slow DB query holding lock, exhausted pool

STEP 7: Heap analysis for OOM
curl -o heap.hprof http://app:8081/actuator/heapdump
# Open in Eclipse MAT or VisualVM
# Look for: large retained objects, leaked collections, connection objects

COMMON ROOT CAUSES:
│ Symptom                    │ Root Cause                     │ Quick Fix          │
│ CPU spike                  │ Infinite loop / regex           │ Thread dump, kill  │
│ Memory growing slowly      │ Memory leak (cache, listeners)  │ Heap dump, restart │
│ DB connections exhausted   │ Connection leak / slow queries  │ Pool size, fix leak│
│ High error rate after deploy│ Config change / null pointer   │ Rollback, hotfix   │
│ Kafka lag growing          │ Slow consumer / DB bottleneck   │ Scale consumers    │
```

---

*Next: [11-coding-problems.md](./11-coding-problems.md)*
