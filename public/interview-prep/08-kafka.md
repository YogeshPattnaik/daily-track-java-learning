# Apache Kafka – Interview Preparation

---

## MEDIUM QUESTIONS

---

### 1. What is Kafka and Why is it Used?

Apache Kafka is a **distributed event streaming platform** — a high-throughput, fault-tolerant, durable message broker designed for real-time data pipelines and event-driven architectures.

```
Traditional Request-Response:
Service A ──HTTP──→ Service B  (tight coupling, synchronous)

Kafka Event Streaming:
Service A ──publish──→ [Kafka Topic] ──consume──→ Service B
                                               ──consume──→ Service C
                                               ──consume──→ Service D

Benefits:
✓ Decoupled – producer doesn't know about consumers
✓ Durable – messages stored on disk (configurable retention)
✓ Replay – consumers can re-read past messages
✓ High throughput – millions of messages/second
✓ Scalable – horizontal partitioning
✓ Fault tolerant – replicated across brokers
```

**Real use cases in HRMS:**
- Employee onboarded → notify IT, Payroll, Access Control
- Salary processed → generate payslip, update ledger, send notification
- Leave approved → update attendance, notify manager
- Audit trail of all HR events

---

### 2. Kafka vs RabbitMQ

| Feature | Kafka | RabbitMQ |
|---|---|---|
| Type | Event log / streaming | Message queue |
| Message retention | Days/weeks/forever | Deleted after consumption |
| Replay messages | Yes | No |
| Throughput | Very high (millions/sec) | Moderate |
| Ordering | Per partition | Per queue |
| Consumer model | Pull (consumer polls) | Push (broker pushes) |
| Protocol | Custom binary (Kafka Protocol) | AMQP |
| Routing | Topic + partition key | Exchange → routing key |
| Use case | Event streaming, audit, analytics | Task queues, RPC, workflows |

```
Choose Kafka when:
✓ Need message replay / event sourcing
✓ High throughput (millions of events)
✓ Multiple consumers reading same data
✓ Analytics / data pipelines
✓ Event-driven microservices

Choose RabbitMQ when:
✓ Complex routing (topic/fanout/direct exchanges)
✓ Request-reply (RPC pattern)
✓ Message TTL, dead letter queues needed
✓ Lower latency for small messages
✓ Traditional task queue pattern
```

---

### 3. Topic, Partition, Offset Explanation

```
TOPIC: Named category for messages (like a table in DB)
       e.g., "employee.events", "payroll.processed"

PARTITION: A topic is split into N ordered partitions
           Enables parallelism – each partition is an independent log

OFFSET: Sequential ID of each message within a partition
        Consumer tracks its position (offset) to know where it left off

Visualization:
Topic: "employee.events" (3 partitions)

Partition 0: [msg0|offset=0] [msg1|offset=1] [msg4|offset=2] [msg7|offset=3]
Partition 1: [msg2|offset=0] [msg5|offset=1] [msg8|offset=2]
Partition 2: [msg3|offset=0] [msg6|offset=1] [msg9|offset=2]

Consumer committed offset: P0=3, P1=2, P2=1
→ On restart, consumer reads from where it stopped
```

**Key rules:**
- Messages in a single partition are **strictly ordered**
- No ordering guarantee **across** partitions
- Same **key** → always same partition (e.g., `empId` → consistent partitioning)

```java
// Publishing with partition key (empId)
kafkaTemplate.send("employee.events",
    String.valueOf(empId),  // key → determines partition
    new EmployeeEvent(emp)  // value
);
// All events for empId=42 go to same partition → ordered processing
```

---

### 4. Producer and Consumer Basics

```java
// PRODUCER
@Configuration
public class KafkaProducerConfig {
    @Bean
    public ProducerFactory<String, Object> producerFactory() {
        Map<String, Object> props = new HashMap<>();
        props.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, "localhost:9092");
        props.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class);
        props.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, JsonSerializer.class);
        props.put(ProducerConfig.ACKS_CONFIG, "all");        // wait for all replicas
        props.put(ProducerConfig.RETRIES_CONFIG, 3);
        props.put(ProducerConfig.ENABLE_IDEMPOTENCE_CONFIG, true); // exactly-once
        return new DefaultKafkaProducerFactory<>(props);
    }

    @Bean
    public KafkaTemplate<String, Object> kafkaTemplate() {
        return new KafkaTemplate<>(producerFactory());
    }
}

@Service
public class EmployeeEventPublisher {
    @Autowired private KafkaTemplate<String, Object> kafkaTemplate;

    public void publishOnboarding(Employee emp) {
        EmployeeOnboardedEvent event = new EmployeeOnboardedEvent(
            emp.getId(), emp.getName(), emp.getEmail(), LocalDateTime.now()
        );
        ListenableFuture<SendResult<String, Object>> future =
            kafkaTemplate.send("employee.events", emp.getId().toString(), event);

        future.addCallback(
            result -> log.info("Published: offset={}", result.getRecordMetadata().offset()),
            ex -> log.error("Publish failed: {}", ex.getMessage())
        );
    }
}

// CONSUMER
@Configuration
public class KafkaConsumerConfig {
    @Bean
    public ConsumerFactory<String, EmployeeOnboardedEvent> consumerFactory() {
        Map<String, Object> props = new HashMap<>();
        props.put(ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, "localhost:9092");
        props.put(ConsumerConfig.GROUP_ID_CONFIG, "payroll-service");
        props.put(ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class);
        props.put(ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG, JsonDeserializer.class);
        props.put(ConsumerConfig.AUTO_OFFSET_RESET_CONFIG, "earliest"); // start from beginning
        props.put(ConsumerConfig.ENABLE_AUTO_COMMIT_CONFIG, false);     // manual commit
        return new DefaultKafkaConsumerFactory<>(props);
    }
}

@Service
public class PayrollConsumer {
    @KafkaListener(topics = "employee.events", groupId = "payroll-service")
    public void handleOnboarding(
            @Payload EmployeeOnboardedEvent event,
            @Header(KafkaHeaders.RECEIVED_PARTITION) int partition,
            @Header(KafkaHeaders.OFFSET) long offset,
            Acknowledgment ack) {
        try {
            payrollService.createAccount(event.getEmployeeId());
            ack.acknowledge(); // manual commit offset after success
        } catch (Exception e) {
            log.error("Failed to process onboarding event: {}", event);
            // Do NOT ack → message will be re-delivered
        }
    }
}
```

---

### 5. Consumer Groups Concept

```
Consumer Group: A set of consumers sharing work for a topic.
Each partition is assigned to EXACTLY ONE consumer in a group.

Topic: "employee.events" (4 partitions)

Consumer Group "payroll-service" (2 consumers):
Consumer 1 → Partition 0, Partition 1
Consumer 2 → Partition 2, Partition 3
→ Parallel processing, each event processed ONCE by group

Consumer Group "it-service" (1 consumer):
Consumer 1 → Partition 0, 1, 2, 3 (handles all)
→ This group ALSO receives ALL events independently

Consumer Group "notification-service" (4 consumers):
Consumer 1 → Partition 0
Consumer 2 → Partition 1
Consumer 3 → Partition 2
Consumer 4 → Partition 3
→ Maximum parallelism (consumers = partitions)

If consumers > partitions: extra consumers are idle!
If consumers < partitions: some consumers handle multiple partitions

Rule: Number of partitions = maximum parallelism for a group
```

---

## HARD QUESTIONS

---

### 6. Kafka Internal Architecture

```
Kafka Cluster:

                ┌──────────────────────────────────────────────────┐
                │                  ZooKeeper (or KRaft)             │
                │  - Cluster metadata, leader election              │
                └──────────────────────────────────────────────────┘
                              ↕
    ┌────────────┐   ┌────────────┐   ┌────────────┐
    │  Broker 1  │   │  Broker 2  │   │  Broker 3  │
    │            │   │            │   │            │
    │ P0 LEADER  │   │ P0 FOLLOWER│   │ P0 FOLLOWER│
    │ P1 FOLLOWER│   │ P1 LEADER  │   │ P1 FOLLOWER│
    │ P2 FOLLOWER│   │ P2 FOLLOWER│   │ P2 LEADER  │
    └────────────┘   └────────────┘   └────────────┘

Topics stored as segment files on disk:
Broker 1 disk:
/kafka/logs/employee.events-0/
    00000000000000000000.log   (actual messages)
    00000000000000000000.index (offset → file position)
    00000000000000000000.timeindex (timestamp → offset)

Write path:
Producer → Broker Leader (P0) → writes to log → replicates to followers
Ack when: all ISR (In-Sync Replicas) confirmed write (acks=all)

Read path:
Consumer polls Leader → reads from log segment
Consumer commits offset (to __consumer_offsets internal topic)
```

**Log compaction:**
```
Normal topic: retains messages for retention period (e.g., 7 days)
Compacted topic: retains LATEST value per key forever
→ Used for: configuration, user preferences, entity snapshots
```

---

### 7. How Kafka Ensures Fault Tolerance?

```
1. REPLICATION
   - Each partition has 1 leader + N-1 replicas (followers)
   - Default replication factor = 3
   - ISR (In-Sync Replicas) – followers that are caught up with leader

2. LEADER ELECTION
   - Leader broker fails → ZooKeeper elects new leader from ISR
   - New leader was in sync → no data loss
   - Takes < 1 second typically

3. DURABLE STORAGE
   - Messages written to disk (not just memory)
   - Even if broker restarts, data survives

4. PRODUCER ACKS
   acks=0  → fire and forget (fastest, data loss possible)
   acks=1  → leader confirmed (balance)
   acks=all → all ISR confirmed (slowest, zero data loss)

5. CONSUMER OFFSET TRACKING
   - Offsets stored in __consumer_offsets (internal Kafka topic)
   - Consumer crash → restart from last committed offset
   - No messages lost (may replay if offset not committed)
```

```yaml
# Fault-tolerant Kafka setup
spring:
  kafka:
    bootstrap-servers: broker1:9092,broker2:9092,broker3:9092
    producer:
      acks: all
      retries: 3
      enable-idempotence: true
    consumer:
      group-id: payroll-service
      auto-offset-reset: earliest
      enable-auto-commit: false
```

---

### 8. At-Least-Once vs Exactly-Once Semantics

| Delivery | Producer behavior | Consumer behavior |
|---|---|---|
| At most once | No retry on failure | Auto-commit before processing |
| At least once | Retry on failure | Manual commit after processing |
| Exactly once | Idempotent producer + transactions | Transactional consumer |

```java
// AT LEAST ONCE (most common – handle duplicates in consumer)
@KafkaListener(topics = "payments")
public void processPayment(PaymentEvent event, Acknowledgment ack) {
    // May receive same event twice if crash after process but before ack
    if (!paymentRepo.existsByIdempotencyKey(event.getIdempotencyKey())) {
        paymentRepo.save(process(event)); // deduplicate check
    }
    ack.acknowledge(); // commit offset AFTER processing
}

// EXACTLY ONCE (Kafka Transactions)
@Bean
public ProducerFactory<String, Object> exactlyOnceProducer() {
    Map<String, Object> props = new HashMap<>();
    props.put(ProducerConfig.ENABLE_IDEMPOTENCE_CONFIG, true);
    props.put(ProducerConfig.TRANSACTIONAL_ID_CONFIG, "hrms-tx-1"); // unique per producer
    // ...
    return new DefaultKafkaProducerFactory<>(props);
}

// Read-Process-Write exactly once:
@Transactional
public void processAndPublish(ConsumerRecord<String, PaymentEvent> record) {
    kafkaTemplate.executeInTransaction(ops -> {
        // atomic: consume + process + publish new event
        PaymentProcessed result = processPayment(record.value());
        ops.send("payment.processed", result);
        return result;
    });
    // Kafka commits both: produce to output topic + consumer offset atomically
}
```

---

### 9. Handling Message Duplication

```java
// Sources of duplication:
// 1. Producer retry → message sent twice (network timeout)
// 2. Consumer crash after processing but before committing offset → reprocessed

// Solution 1: Idempotent producer (prevents producer duplicates)
props.put(ProducerConfig.ENABLE_IDEMPOTENCE_CONFIG, true);
// Kafka assigns sequence numbers, deduplicates on broker side

// Solution 2: Idempotent consumer (handle consumer duplicates)
@KafkaListener(topics = "employee.events")
public void handleOnboarding(EmployeeOnboardedEvent event) {
    String key = "processed:" + event.getEventId();

    // Check Redis: already processed?
    if (redis.hasKey(key)) {
        log.info("Duplicate event {}, skipping", event.getEventId());
        return;
    }

    // Process
    payrollService.createAccount(event.getEmployeeId());

    // Mark as processed (TTL matches message retention)
    redis.opsForValue().set(key, "1", Duration.ofDays(7));
}

// Solution 3: Database unique constraint
@Transactional
public void processPayment(PaymentEvent event) {
    try {
        Payment payment = new Payment(event.getPaymentId(), event.getAmount());
        paymentRepo.save(payment); // UNIQUE constraint on paymentId
    } catch (DataIntegrityViolationException e) {
        log.warn("Duplicate payment event {}, ignoring", event.getPaymentId());
    }
}
```

---

### 10. Rebalancing Issues in Consumers

```
Rebalancing: When consumers join/leave a group, partitions are reassigned.
During rebalance → ALL consumers STOP processing!

Problems:
1. Frequent rebalances → processing pauses
2. Rebalance storm – slow consumer causes repeated rebalances

Causes of unexpected rebalances:
- Consumer takes too long to process (> max.poll.interval.ms)
- Consumer can't send heartbeat (> session.timeout.ms)
- Consumer crashes

FIXES:
```

```yaml
spring:
  kafka:
    consumer:
      # Allow more time between polls (if processing is slow)
      properties:
        max.poll.interval.ms: 300000    # 5 minutes (default: 5min)
        session.timeout.ms: 45000       # heartbeat timeout
        heartbeat.interval.ms: 15000    # send heartbeat every 15s

        # Fetch fewer messages per poll (if each takes long)
        max.poll.records: 10            # default: 500
```

```java
// Static membership – prevents rebalance on temporary restarts
@KafkaListener(
    topics = "employee.events",
    groupId = "payroll-service",
    properties = {"group.instance.id=payroll-instance-1"} // static ID
)
// With static membership: rejoining consumer gets same partitions back
// No full rebalance if rejoin happens within session.timeout.ms
```

---

### 11. Kafka Ordering Guarantees

```
WITHIN partition: Messages are STRICTLY ordered (FIFO)
ACROSS partitions: NO ordering guarantee

How to ensure ordering for related events:
→ Use the entity ID as the partition KEY

// All events for employee 42 → same partition → in order
kafkaTemplate.send("employee.events",
    String.valueOf(empId), // KEY = empId
    event
);

// Events for emp 42: HIRED(t=1) → PROMOTED(t=2) → RESIGNED(t=3)
// All on same partition → processed in order

// PROBLEM: If partitions rebalanced, same key still goes to same partition
// (unless partition count changes – avoid changing partition count after creation)

// GLOBAL ordering (all events ordered):
// → Use single partition topic (limits throughput to 1 consumer)
// → Rarely needed; usually per-entity ordering is sufficient
```

---

### 12. When NOT to Use Kafka?

```
DON'T use Kafka when:

1. SIMPLE TASK QUEUES
   - You just need a queue with ACK/NACK
   - RabbitMQ is simpler and sufficient

2. REAL-TIME RPC / REQUEST-REPLY
   - HTTP/gRPC is better for synchronous call-response
   - Kafka doesn't natively support request-reply patterns well

3. FEW MESSAGES / LOW THROUGHPUT
   - Kafka cluster has overhead (ZooKeeper, brokers, replication)
   - RabbitMQ or even a DB queue is simpler for small volumes

4. COMPLEX MESSAGE ROUTING
   - RabbitMQ's exchanges/bindings are more flexible for complex routing

5. SMALL MESSAGES NEEDING IMMEDIATE DELIVERY
   - Kafka's batching adds slight latency
   - For latency-critical low-volume, RabbitMQ or Redis Pub/Sub is better

6. WHEN YOUR TEAM LACKS KAFKA EXPERTISE
   - Kafka has significant operational complexity
   - Managed services (Confluent, MSK) help but cost more

7. STRICT FINANCIAL EXACTLY-ONCE
   - Kafka exactly-once is complex to implement correctly
   - Consider traditional RDBMS transactions for simple cases

USE KAFKA when you need:
✓ High throughput (100K+ events/sec)
✓ Message replay / event sourcing
✓ Multiple independent consumers for same events
✓ Durable event log
✓ Real-time data pipelines
```

---

*Next: [09-aws.md](./09-aws.md)*
