# Spring Boot – Interview Preparation

---

## MEDIUM QUESTIONS

---

### 1. What is Spring Boot?

Spring Boot is an **opinionated framework** built on top of Spring that eliminates boilerplate configuration by providing auto-configuration, embedded servers, and production-ready features.

**Key problems it solves:**
- No need to configure DispatcherServlet, DataSource, JPA manually
- Embedded Tomcat/Jetty — no separate server deployment
- Starter dependencies manage version compatibility
- Actuator provides health checks, metrics out of the box

```java
// A complete REST API in minimal code:
@SpringBootApplication
public class HrmsApplication {
    public static void main(String[] args) {
        SpringApplication.run(HrmsApplication.class, args);
    }
}

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {
    @Autowired EmployeeRepository repo;

    @GetMapping
    public List<Employee> getAll() { return repo.findAll(); }
}
// That's it! Spring Boot auto-configured:
// - Embedded Tomcat on port 8080
// - Jackson for JSON serialization
// - JPA with Hibernate
// - Connection pooling with HikariCP
// - DispatcherServlet mapped to /
```

---

### 2. Spring Boot vs Spring

| Feature | Spring Framework | Spring Boot |
|---|---|---|
| Configuration | Manual XML / Java config | Auto-configuration |
| Server | External (deploy WAR) | Embedded (JAR) |
| Dependencies | Manual, version conflicts | Starters (managed versions) |
| Setup time | Hours | Minutes |
| Production features | Manual setup | Actuator built-in |
| Opinionated? | No | Yes (sensible defaults) |

```xml
<!-- Spring Boot starter – one dependency pulls all needed libraries -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
    <!-- Pulls in: spring-web, spring-webmvc, spring-core, jackson, tomcat, etc. -->
</dependency>

<!-- vs Spring (manual, manage versions yourself) -->
<dependency><groupId>org.springframework</groupId><artifactId>spring-web</artifactId><version>6.1.0</version></dependency>
<dependency><groupId>org.springframework</groupId><artifactId>spring-webmvc</artifactId><version>6.1.0</version></dependency>
<dependency><groupId>com.fasterxml.jackson.core</groupId><artifactId>jackson-databind</artifactId><version>2.15.0</version></dependency>
```

---

### 3. @SpringBootApplication Internals

`@SpringBootApplication` is a composed annotation combining three annotations:

```java
@SpringBootApplication
// = @Configuration + @EnableAutoConfiguration + @ComponentScan

@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@SpringBootConfiguration       // marks class as @Configuration
@EnableAutoConfiguration       // triggers auto-config magic
@ComponentScan                 // scans package and sub-packages
public @interface SpringBootApplication {
    // can customize:
    Class<?>[] exclude() default {};     // exclude specific auto-configs
    String[] scanBasePackages() default {}; // change scan path
}

// Example with customization:
@SpringBootApplication(
    exclude = {DataSourceAutoConfiguration.class},  // no DB auto-config
    scanBasePackages = {"com.hrms", "com.shared"}   // custom scan paths
)
public class HrmsApplication {
    public static void main(String[] args) {
        SpringApplication app = new SpringApplication(HrmsApplication.class);
        app.setBannerMode(Banner.Mode.OFF);
        app.run(args);
    }
}
```

---

### 4. application.properties vs application.yml

Both configure Spring Boot, but YAML is more structured and readable for complex config.

```properties
# application.properties – flat key-value
server.port=8080
server.servlet.context-path=/hrms
spring.datasource.url=jdbc:mysql://localhost:3306/hrmsdb
spring.datasource.username=root
spring.datasource.password=secret
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
logging.level.com.hrms=DEBUG
```

```yaml
# application.yml – hierarchical (preferred for complex config)
server:
  port: 8080
  servlet:
    context-path: /hrms

spring:
  datasource:
    url: jdbc:mysql://localhost:3306/hrmsdb
    username: root
    password: secret
    hikari:
      maximum-pool-size: 20
  jpa:
    hibernate:
      ddl-auto: update
    show-sql: true

logging:
  level:
    com.hrms: DEBUG
    org.springframework.web: INFO

hrms:
  security:
    jwt-secret: mySecretKey
    token-expiry: 86400
```

```java
// Reading custom properties
@ConfigurationProperties(prefix = "hrms.security")
@Component
public class SecurityProperties {
    private String jwtSecret;
    private int tokenExpiry;
    // getters/setters
}
```

**YAML pitfall:** Indentation is significant (use spaces, not tabs). Properties files are easier to merge in git.

---

### 5. Spring Profiles – Use Cases

Profiles allow different configurations per environment (dev, test, prod).

```yaml
# application.yml (common config)
spring:
  application:
    name: hrms-backend

---
# Dev profile
spring:
  config:
    activate:
      on-profile: dev
  datasource:
    url: jdbc:h2:mem:hrmsdev
  jpa:
    show-sql: true
logging:
  level:
    root: DEBUG

---
# Prod profile
spring:
  config:
    activate:
      on-profile: prod
  datasource:
    url: jdbc:mysql://prod-db.internal:3306/hrms
  jpa:
    show-sql: false
logging:
  level:
    root: WARN
```

```java
// Profile-specific beans
@Configuration
public class NotificationConfig {

    @Bean
    @Profile("dev")
    public NotificationService consoleNotification() {
        return new ConsoleNotificationService(); // logs to console in dev
    }

    @Bean
    @Profile("prod")
    public NotificationService emailNotification() {
        return new EmailNotificationService(); // real emails in prod
    }
}

// Activate profile:
// 1. JVM arg: -Dspring.profiles.active=prod
// 2. Env var: SPRING_PROFILES_ACTIVE=prod
// 3. In application.yml: spring.profiles.active=prod
// 4. Programmatically:
SpringApplication app = new SpringApplication(HrmsApplication.class);
app.setAdditionalProfiles("dev");
```

---

### 6. Embedded Server Benefits

```
Traditional deployment:                 Spring Boot:
────────────────────────────           ──────────────────────────────
1. Package app as WAR                  1. Package app as FAT JAR
2. Install Tomcat separately           2. No external server needed
3. Deploy WAR to Tomcat                3. java -jar hrms.jar
4. Configure server externally         4. Server config in application.yml
5. Restart server to redeploy          5. Just redeploy new JAR

Benefits:
✓ Portable – same JAR runs everywhere (dev laptop, Docker, EC2)
✓ Self-contained – no dependency on server setup
✓ Microservices-friendly – each service is an independent JAR
✓ CI/CD-friendly – no server config scripts needed
✓ Multiple services on same machine (different ports)
✓ Simpler Docker images
```

```dockerfile
# Simple Dockerfile for Spring Boot
FROM eclipse-temurin:21-jre
COPY target/hrms.jar app.jar
ENTRYPOINT ["java", "-jar", "/app.jar"]
# No Tomcat install, no WAR, no server config
```

```yaml
# Switch embedded server
dependencies {
  implementation 'org.springframework.boot:spring-boot-starter-web'
  // Default: Tomcat
  // Switch to Jetty:
  implementation('org.springframework.boot:spring-boot-starter-web') {
    exclude group: 'org.springframework.boot', module: 'spring-boot-starter-tomcat'
  }
  implementation 'org.springframework.boot:spring-boot-starter-jetty'
}
```

---

### 7. Actuator Endpoints and Usage

Spring Boot Actuator provides production monitoring endpoints out of the box.

```yaml
# Enable all endpoints (default: only /health and /info)
management:
  endpoints:
    web:
      exposure:
        include: "*"   # or: health,info,metrics,env,beans,loggers
  endpoint:
    health:
      show-details: always
  server:
    port: 8081  # separate port for actuator (security best practice)
```

```
Key endpoints:
GET /actuator/health         – App health (DB, Redis, disk space)
GET /actuator/info           – Build info, git commit
GET /actuator/metrics        – JVM metrics, HTTP request stats
GET /actuator/metrics/jvm.memory.used – specific metric
GET /actuator/env            – All environment properties
GET /actuator/beans          – All Spring beans in context
GET /actuator/mappings       – All @RequestMapping paths
GET /actuator/loggers        – Log level per package
POST /actuator/loggers/com.hrms – Change log level at runtime
GET /actuator/threaddump     – Thread dump
GET /actuator/heapdump       – Heap dump (download)
POST /actuator/shutdown      – Gracefully shut down app
```

```java
// Custom health indicator
@Component
public class ExternalApiHealthIndicator implements HealthIndicator {
    @Autowired private ExternalApiService apiService;

    @Override
    public Health health() {
        if (apiService.isAvailable()) {
            return Health.up()
                .withDetail("externalApi", "Connected")
                .build();
        }
        return Health.down()
            .withDetail("externalApi", "Unreachable")
            .withDetail("lastChecked", LocalDateTime.now())
            .build();
    }
}
// Shows in /actuator/health response

// Custom info endpoint
@Component
public class AppInfoContributor implements InfoContributor {
    @Override
    public void contribute(Info.Builder builder) {
        builder.withDetail("moduleName", "HRMS Backend")
               .withDetail("version", "2.1.0")
               .withDetail("buildDate", "2024-01-15");
    }
}
```

---

## HARD QUESTIONS

---

### 8. How Does Auto-Configuration Work Internally?

```
Auto-Configuration Flow:

1. @SpringBootApplication → @EnableAutoConfiguration
2. AutoConfigurationImportSelector reads:
   META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
   (hundreds of auto-config class names)
3. Each AutoConfiguration class has @Conditional annotations
4. Conditions evaluated → only matching configs loaded
5. Beans defined in matching configs added to ApplicationContext
```

```java
// Example: DataSourceAutoConfiguration (simplified)
@AutoConfiguration
@ConditionalOnClass({ DataSource.class, EmbeddedDatabaseType.class })
@ConditionalOnMissingBean(type = "io.r2dbc.spi.ConnectionFactory")
@EnableConfigurationProperties(DataSourceProperties.class)
@Import({ DataSourcePoolMetadataProvidersConfiguration.class,
          DataSourceCheckpointRestoreConfiguration.class })
public class DataSourceAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public DataSourceProperties dataSourceProperties() {
        return new DataSourceProperties();
    }
}

// Key @Conditional annotations:
@ConditionalOnClass(DataSource.class)      // bean created if class on classpath
@ConditionalOnMissingBean(DataSource.class) // bean created if YOU haven't defined one
@ConditionalOnProperty("spring.cache.type", havingValue = "redis")
@ConditionalOnWebApplication               // only for web apps
@ConditionalOnExpression("${feature.enabled:true}")

// To see what auto-configs were applied/skipped:
java -jar hrms.jar --debug
// Outputs CONDITIONS EVALUATION REPORT
```

---

### 9. How Does Spring Boot Decide Which Bean to Load?

The **Condition evaluation** system decides:

```java
// 1. @ConditionalOnMissingBean – your bean takes priority
@Configuration
public class MyConfig {
    @Bean
    @ConditionalOnMissingBean  // if you don't define your own, use this
    public ObjectMapper objectMapper() {
        return new ObjectMapper(); // Spring Boot's default
    }
}

// Your custom ObjectMapper overrides it:
@Bean
public ObjectMapper customObjectMapper() {
    ObjectMapper mapper = new ObjectMapper();
    mapper.configure(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS, false);
    mapper.registerModule(new JavaTimeModule());
    return mapper;
} // Spring Boot sees YOUR bean → skips its own

// 2. @Primary – multiple beans of same type, which one wins?
@Bean
@Primary  // injected by default
public DataSource primaryDataSource() { return hikariDataSource(); }

@Bean("readOnlyDS")
public DataSource readReplicaDataSource() { return readOnlyDataSource(); }

// 3. @Qualifier – explicit selection
@Autowired
@Qualifier("readOnlyDS")
private DataSource readDS;

// 4. Auto-config ordering
@AutoConfiguration(after = DataSourceAutoConfiguration.class) // run after
@AutoConfiguration(before = HibernateJpaAutoConfiguration.class) // run before
```

---

### 10. Custom Auto-Configuration – How?

```java
// 1. Create auto-configuration class
@AutoConfiguration
@ConditionalOnClass(AuditService.class)
@ConditionalOnProperty(prefix = "hrms.audit", name = "enabled", havingValue = "true")
@EnableConfigurationProperties(AuditProperties.class)
public class AuditAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public AuditService auditService(AuditProperties props) {
        return new DefaultAuditService(props.getTableName(), props.isAsync());
    }
}

// 2. Properties class
@ConfigurationProperties(prefix = "hrms.audit")
public class AuditProperties {
    private boolean enabled = false;
    private String tableName = "audit_logs";
    private boolean async = true;
    // getters/setters
}

// 3. Register in META-INF/spring/
// File: src/main/resources/META-INF/spring/
//       org.springframework.boot.autoconfigure.AutoConfiguration.imports
// Content:
com.hrms.autoconfigure.AuditAutoConfiguration

// Usage (in another project importing your library):
// application.yml:
hrms:
  audit:
    enabled: true
    table-name: custom_audit
// AuditService bean auto-created!
```

---

### 11. Spring Boot Startup Flow in Detail

```
Startup sequence:

1. main() calls SpringApplication.run()
2. SpringApplication created:
   - Detects application type (SERVLET/REACTIVE/NONE)
   - Loads ApplicationContextInitializers from spring.factories
   - Loads ApplicationListeners

3. Environment prepared:
   - PropertySources loaded (application.yml, env vars, system props)
   - Active profiles determined

4. ApplicationContext created (AnnotationConfigServletWebServerApplicationContext)

5. ApplicationContextInitializers run (pre-refresh)

6. Context refresh() (the main phase):
   a. BeanDefinitionRegistry populated (ComponentScan + @Bean methods)
   b. BeanFactoryPostProcessors run (ConfigurationClassPostProcessor, etc.)
   c. BeanPostProcessors registered
   d. Singleton beans instantiated + initialized
   e. Auto-configurations applied (conditionally)
   f. Embedded web server started

7. ApplicationStartedEvent published
8. CommandLineRunner & ApplicationRunner beans run
9. ApplicationReadyEvent published → app accepts requests
```

```java
// Hook into startup
@Component
public class DataLoadRunner implements CommandLineRunner {
    @Autowired private DepartmentRepository deptRepo;

    @Override
    public void run(String... args) throws Exception {
        if (deptRepo.count() == 0) {
            // seed initial data
            deptRepo.saveAll(List.of(
                new Department("Engineering"),
                new Department("HR"),
                new Department("Finance")
            ));
        }
    }
}

// ApplicationRunner gets typed args
@Component
@Order(1)  // run before other runners
public class CacheWarmupRunner implements ApplicationRunner {
    @Override
    public void run(ApplicationArguments args) {
        if (args.containsOption("warmup")) {
            cacheService.preload();
        }
    }
}
```

---

### 12. How Do You Override Default Auto-Config?

```java
// Method 1: Define your own bean (@ConditionalOnMissingBean)
@Bean
public TaskExecutor asyncExecutor() {
    ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
    executor.setCorePoolSize(20);
    executor.setMaxPoolSize(100);
    executor.setThreadNamePrefix("hrms-");
    executor.initialize();
    return executor;
}
// Spring Boot's default TaskExecutionAutoConfiguration skips its TaskExecutor

// Method 2: Exclude specific auto-config
@SpringBootApplication(exclude = {
    SecurityAutoConfiguration.class,    // roll your own security
    DataSourceAutoConfiguration.class,  // multiple datasources
    FlywayAutoConfiguration.class       // manage Flyway manually
})

// Or in properties:
// spring.autoconfigure.exclude=org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration

// Method 3: Property-based override
spring:
  jackson:
    serialization:
      write-dates-as-timestamps: false   # overrides Jackson auto-config default
  datasource:
    hikari:
      maximum-pool-size: 50              # overrides default pool size
```

---

### 13. Production-Readiness Concerns in Spring Boot

```yaml
# Production application.yml
server:
  port: 8080
  shutdown: graceful  # graceful shutdown
  tomcat:
    max-threads: 200
    accept-count: 100
    connection-timeout: 20000

spring:
  jpa:
    open-in-view: false  # close OSIV (connection leak prevention)
    show-sql: false       # never in prod (performance + security)
  datasource:
    hikari:
      maximum-pool-size: 20
      connection-timeout: 30000
      max-lifetime: 1800000

management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics
  server:
    port: 8081  # actuator on different port

logging:
  level:
    root: WARN
    com.hrms: INFO
```

```java
// 1. Health checks
@Component
public class DatabaseHealthIndicator extends AbstractHealthIndicator {
    @Override
    protected void doHealthCheck(Health.Builder builder) {
        // Check DB connectivity
    }
}

// 2. Circuit breaker for external calls
@CircuitBreaker(name = "paymentService", fallbackMethod = "fallbackPayment")
public PaymentResponse processPayment(PaymentRequest req) { ... }

// 3. Rate limiting
@RateLimiter(name = "loginEndpoint")
@PostMapping("/login")
public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest req) { ... }

// 4. Secrets management – never hardcode
@Value("${spring.datasource.password}") // from env var, Vault, AWS SSM
private String dbPassword;

// 5. Request size limits
server:
  tomcat:
    max-http-form-post-size: 2MB
    max-swallow-size: 2MB
spring:
  servlet:
    multipart:
      max-file-size: 10MB
```

---

### 14. Graceful Shutdown Handling

```yaml
# Enable graceful shutdown (Spring Boot 2.3+)
server:
  shutdown: graceful

spring:
  lifecycle:
    timeout-per-shutdown-phase: 30s  # wait up to 30s for active requests
```

```java
// What happens on SIGTERM (Kubernetes pod termination, deployment):
// 1. Spring stops accepting new requests
// 2. Waits for in-flight requests to complete (up to timeout)
// 3. Calls @PreDestroy, DisposableBean.destroy()
// 4. Shuts down thread pools, connection pools
// 5. JVM exits

// Custom shutdown hook
@Component
public class GracefulShutdownHandler {

    @Autowired private ThreadPoolTaskExecutor asyncExecutor;
    @Autowired private KafkaListenerEndpointRegistry kafkaRegistry;

    @PreDestroy
    public void onShutdown() {
        log.info("Shutting down...");

        // Stop consuming Kafka messages
        kafkaRegistry.stop();

        // Let current async tasks finish
        asyncExecutor.shutdown();
        try {
            asyncExecutor.getThreadPoolExecutor().awaitTermination(30, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }

        log.info("Shutdown complete");
    }
}

// Kubernetes deployment config for graceful shutdown
// spec.terminationGracePeriodSeconds: 60
// preStop hook to delay SIGTERM:
// lifecycle:
//   preStop:
//     exec:
//       command: ["sleep", "5"]  # allow time for load balancer to drain
```

---

*Next: [06-microservices.md](./06-microservices.md)*
