# Spring Core + MVC – Interview Preparation

---

## MEDIUM QUESTIONS

---

### 1. What is Dependency Injection?

**Dependency Injection (DI)** is a design pattern where an object receives its dependencies from an external source rather than creating them itself. Spring's IoC (Inversion of Control) container manages this.

```java
// WITHOUT DI – tightly coupled (bad)
public class EmployeeService {
    private EmployeeRepository repo = new EmployeeRepositoryImpl(); // hardcoded
    private EmailService emailService = new EmailServiceImpl();     // hardcoded
    // Cannot swap implementations, hard to test
}

// WITH DI – loosely coupled (good)
@Service
public class EmployeeService {
    private final EmployeeRepository repo;
    private final EmailService emailService;

    // Spring injects implementations
    public EmployeeService(EmployeeRepository repo, EmailService emailService) {
        this.repo = repo;
        this.emailService = emailService;
    }
}

// Benefits:
// 1. Loose coupling – depend on interfaces, not implementations
// 2. Testability – inject mocks in unit tests
// 3. Single Responsibility – class doesn't manage its own dependencies
// 4. Configurability – swap implementations via config

// In tests:
@ExtendWith(MockitoExtension.class)
class EmployeeServiceTest {
    @Mock EmployeeRepository repo;         // mock injected
    @Mock EmailService emailService;       // mock injected
    @InjectMocks EmployeeService service;  // real service with mocks

    @Test
    void testGetEmployee() {
        when(repo.findById(1L)).thenReturn(Optional.of(new Employee("John")));
        Employee result = service.findById(1L);
        assertEquals("John", result.getName());
    }
}
```

---

### 2. Types of Injection – Which is Best and Why?

#### Constructor Injection (Recommended)
```java
@Service
public class EmployeeService {
    private final EmployeeRepository empRepo;
    private final DepartmentRepository deptRepo;

    // Spring auto-wires when single constructor (no @Autowired needed since Spring 4.3)
    public EmployeeService(EmployeeRepository empRepo, DepartmentRepository deptRepo) {
        this.empRepo = empRepo;
        this.deptRepo = deptRepo;
    }
}
// WHY BEST:
// ✓ Dependencies are final (immutable after construction)
// ✓ Circular dependencies fail at startup (visible error)
// ✓ Easy to test – just pass mocks in constructor
// ✓ Mandatory dependencies are explicit
```

#### Setter Injection
```java
@Service
public class NotificationService {
    private EmailService emailService;

    @Autowired
    public void setEmailService(EmailService emailService) {
        this.emailService = emailService;
    }
}
// Use for: OPTIONAL dependencies, or circular dependency resolution
// ✗ Dependency can be null if setter not called
// ✗ Not immutable
```

#### Field Injection (Avoid in production)
```java
@Service
public class ReportService {
    @Autowired
    private EmployeeRepository empRepo; // direct field injection

    @Autowired
    private ReportGenerator generator;
}
// ✗ Cannot be final
// ✗ Hidden dependencies (class looks like it has none from outside)
// ✗ Harder to test without Spring context
// ✗ Circular dependencies silently resolved (mask design issues)
```

**Rule:** Always use **constructor injection** for mandatory dependencies. Setter injection for optional.

---

### 3. @Component, @Service, @Repository

All three are Spring-managed beans (all extend `@Component`). The difference is **semantic** and one has extra behavior:

```java
// @Component – generic Spring-managed bean
@Component
public class JsonParser {
    public <T> T parse(String json, Class<T> type) { ... }
}

// @Service – business logic layer
@Service
public class PayrollService {
    // Marks this as service layer – no extra behavior
    // Convention: business logic lives here
    public Payroll calculatePayroll(Employee emp) { ... }
}

// @Repository – data access layer
@Repository
public class EmployeeRepositoryImpl implements EmployeeRepository {
    // EXTRA BEHAVIOR: Spring translates DB-specific exceptions
    // (SQLException, HibernateException) → Spring's DataAccessException hierarchy
    // Works with @Transactional support
}

// Why @Repository is special:
// Without @Repository: throws HibernateException (Hibernate-specific)
// With @Repository: throws DataAccessException (Spring abstraction)
// → Your service doesn't need to know which DB technology is used

// @Controller – web layer (returns views/templates)
@Controller
public class DashboardController {
    @GetMapping("/dashboard")
    public String showDashboard(Model model) {
        return "dashboard"; // returns view name
    }
}

// @RestController = @Controller + @ResponseBody
@RestController
public class EmployeeController {
    @GetMapping("/api/employees")
    public List<EmployeeDTO> getAll() {
        return service.findAll(); // auto-serialized to JSON
    }
}
```

---

### 4. Spring Bean Lifecycle

```
LIFECYCLE PHASES:

1. Instantiation (constructor called)
2. Dependency Injection (properties/constructor args set)
3. Aware interfaces (setBeanName, setApplicationContext, etc.)
4. BeanPostProcessor.postProcessBeforeInitialization()
5. @PostConstruct / InitializingBean.afterPropertiesSet()
6. BeanPostProcessor.postProcessAfterInitialization()
7. Bean ready for use
   ... application runs ...
8. @PreDestroy / DisposableBean.destroy()
9. GC
```

```java
@Component
public class CacheService implements InitializingBean, DisposableBean {
    private final Map<String, Object> cache = new HashMap<>();

    // Phase 3: Aware
    @Autowired
    private ApplicationContext context; // Spring injects itself

    // Phase 5: Post-construction initialization
    @PostConstruct
    public void warmUpCache() {
        System.out.println("Warming up cache...");
        // Pre-load frequently accessed data
        loadMasterData();
    }

    // Alternative Phase 5: InitializingBean
    @Override
    public void afterPropertiesSet() {
        // runs after @PostConstruct
    }

    // Phase 8: Cleanup
    @PreDestroy
    public void cleanup() {
        System.out.println("Clearing cache...");
        cache.clear();
    }

    // Alternative Phase 8: DisposableBean
    @Override
    public void destroy() {
        // runs after @PreDestroy
    }
}

// @Bean with init/destroy methods
@Bean(initMethod = "init", destroyMethod = "close")
public DataSource dataSource() {
    return new HikariDataSource(config);
}
```

---

### 5. What is ApplicationContext?

`ApplicationContext` is Spring's **IoC container** — it holds all bean definitions, manages their lifecycle, handles DI, events, and more.

```java
// Main implementations:
// AnnotationConfigApplicationContext – pure Java config
// ClassPathXmlApplicationContext    – XML-based config
// WebApplicationContext             – web app context
// SpringApplication.run()           – Spring Boot creates AnnotationConfigServletWebServerApplicationContext

@SpringBootApplication
public class HrmsApplication {
    public static void main(String[] args) {
        ApplicationContext ctx = SpringApplication.run(HrmsApplication.class, args);

        // Manual bean access (rarely needed)
        EmployeeService service = ctx.getBean(EmployeeService.class);

        // List all beans
        String[] beanNames = ctx.getBeanDefinitionNames();
    }
}

// ApplicationContext capabilities:
// 1. Bean factory (instantiate, wire, manage beans)
// 2. MessageSource (i18n)
// 3. ResourceLoader (classpath, filesystem resources)
// 4. ApplicationEventPublisher (event system)
// 5. Environment (property resolution, profiles)

// Publishing and listening to events
@Service
public class EmployeeService {
    @Autowired private ApplicationEventPublisher eventPublisher;

    public Employee onboard(EmployeeDTO dto) {
        Employee emp = save(dto);
        eventPublisher.publishEvent(new EmployeeOnboardedEvent(emp)); // fire event
        return emp;
    }
}

@Component
public class OnboardingListener {
    @EventListener
    public void handleOnboarding(EmployeeOnboardedEvent event) {
        // send welcome email, create system accounts, etc.
    }
}
```

---

### 6. @Controller vs @RestController

```java
// @Controller – for MVC (renders HTML templates like Thymeleaf)
@Controller
public class EmployeeViewController {

    @GetMapping("/employees")
    public String listEmployees(Model model) {
        model.addAttribute("employees", service.findAll());
        return "employee-list"; // resolves to templates/employee-list.html
    }

    // To return JSON from @Controller, add @ResponseBody
    @GetMapping("/api/employees")
    @ResponseBody
    public List<EmployeeDTO> getEmployeesJson() {
        return service.findAll();
    }
}

// @RestController = @Controller + @ResponseBody on every method
@RestController
@RequestMapping("/api/employees")
public class EmployeeRestController {

    @GetMapping
    public List<EmployeeDTO> getAll() {
        return service.findAll(); // auto-converted to JSON
    }

    @PostMapping
    public ResponseEntity<EmployeeDTO> create(@RequestBody @Valid EmployeeDTO dto) {
        EmployeeDTO created = service.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
}
```

---

### 7. @RequestParam vs @PathVariable

```java
@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    // @PathVariable – value embedded in the URL path
    // URL: GET /api/employees/42
    @GetMapping("/{id}")
    public EmployeeDTO getById(@PathVariable Long id) {
        return service.findById(id);
    }

    // @RequestParam – query parameter (?key=value)
    // URL: GET /api/employees?department=IT&status=ACTIVE&page=0&size=20
    @GetMapping
    public Page<EmployeeDTO> search(
        @RequestParam(required = false) String department,
        @RequestParam(defaultValue = "ACTIVE") String status,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return service.search(department, status, page, size);
    }

    // Both together:
    // URL: GET /api/departments/5/employees?status=ACTIVE
    @GetMapping("/departments/{deptId}/employees")
    public List<EmployeeDTO> getByDept(
        @PathVariable Long deptId,
        @RequestParam(defaultValue = "ACTIVE") String status
    ) {
        return service.findByDeptAndStatus(deptId, status);
    }
}

// Summary:
// @PathVariable → identifies a specific RESOURCE → /employees/{id}
// @RequestParam → filters/paginates/searches → /employees?dept=IT
```

---

## HARD QUESTIONS

---

### 8. How Does Spring Manage Beans Internally?

```
Spring Bean Management Flow:

1. SCAN & REGISTER
   @ComponentScan → ClassPathBeanDefinitionScanner
   → finds @Component, @Service, @Repository, @Controller
   → creates BeanDefinition objects (metadata: scope, lazy, depends-on, etc.)
   → registered in BeanDefinitionRegistry (DefaultListableBeanFactory)

2. BeanFactoryPostProcessor runs
   → modifies BeanDefinitions before instantiation
   → PropertySourcesPlaceholderConfigurer resolves ${} placeholders

3. INSTANTIATION (on demand for singletons at startup)
   → Constructor called (or factory method for @Bean)
   → Dependencies injected (resolved from other beans)
   → BeanPostProcessors run (before + after init)

4. READY
   → Stored in SingletonBeanRegistry
   → Subsequent getBean() returns cached instance
```

```java
// Custom BeanFactoryPostProcessor
@Component
public class CustomBeanFactoryPostProcessor implements BeanFactoryPostProcessor {
    @Override
    public void postProcessBeanFactory(ConfigurableListableBeanFactory factory) {
        BeanDefinition bd = factory.getBeanDefinition("employeeService");
        bd.setScope(BeanDefinition.SCOPE_PROTOTYPE); // change scope programmatically
    }
}

// Custom BeanPostProcessor (e.g., @Transactional, @Async use this)
@Component
public class LoggingBeanPostProcessor implements BeanPostProcessor {
    @Override
    public Object postProcessAfterInitialization(Object bean, String beanName) {
        System.out.println("Bean ready: " + beanName);
        return bean; // return a proxy here if needed (AOP)
    }
}
```

---

### 9. Singleton Scope – Thread Safety?

Spring **Singleton** beans are created once and shared across all requests. They are **NOT inherently thread-safe**.

```java
// UNSAFE singleton – mutable state shared across threads
@Service // singleton by default
public class ReportService {
    private List<String> currentReport = new ArrayList<>(); // SHARED state!

    @GetMapping("/report")
    public List<String> generate() {
        currentReport.clear(); // Thread A clears
        // Thread B also modifies currentReport at same time!
        currentReport.add("Line 1");
        return currentReport; // data race!
    }
}

// SAFE – stateless (best practice)
@Service
public class ReportService {
    // NO instance variables that hold request-specific state
    // All state is in local variables (stack – thread-safe by nature)

    public List<String> generate(Long empId) {
        List<String> report = new ArrayList<>(); // local – each thread gets own
        report.add("Employee: " + empId);
        return report; // safe
    }
}

// SAFE – use ThreadLocal for per-thread state
@Service
public class RequestContextService {
    private static final ThreadLocal<String> currentUser = new ThreadLocal<>();

    public void setUser(String user) { currentUser.set(user); }
    public String getUser() { return currentUser.get(); }
    public void clear() { currentUser.remove(); } // always clear!
}

// SAFE – synchronized (when state is necessary)
@Service
public class CounterService {
    private final AtomicLong requestCount = new AtomicLong(0);

    public long incrementAndGet() {
        return requestCount.incrementAndGet(); // atomic, thread-safe
    }
}
```

**Rule:** Make singleton beans **stateless**. Any state should be in local variables, databases, or thread-safe data structures.

---

### 10. Circular Dependency – How Spring Resolves It?

**Circular dependency:** A depends on B, B depends on A.

```java
// PROBLEM with constructor injection:
@Service
public class ServiceA {
    private final ServiceB serviceB;
    public ServiceA(ServiceB serviceB) { this.serviceB = serviceB; }
}

@Service
public class ServiceB {
    private final ServiceA serviceA;
    public ServiceB(ServiceA serviceA) { this.serviceA = serviceA; } // circular!
}
// Spring throws BeanCurrentlyInCreationException at startup
// This is GOOD – it surfaces a design problem

// Spring resolves circular dependencies for SETTER and FIELD injection:
// 1. Create ServiceA instance (empty)
// 2. Create ServiceB instance (empty)
// 3. Inject ServiceA into ServiceB
// 4. Inject ServiceB into ServiceA
// (works because the objects exist before dependencies are injected)

// Resolution approaches:
// 1. Break the cycle – extract shared logic to ServiceC
@Service
public class SharedService { /* common logic */ }

@Service
public class ServiceA {
    private final SharedService shared; // no longer depends on ServiceB
}

// 2. Use @Lazy
@Service
public class ServiceA {
    @Lazy  // creates proxy, actual bean created when first used
    @Autowired
    private ServiceB serviceB;
}

// 3. Use ApplicationContext.getBean() (avoid – couples to Spring API)
// 4. Setter injection (Spring handles it, but masks design problem)
```

---

### 11. @Bean vs @Component

| Feature | `@Bean` | `@Component` |
|---|---|---|
| Where used | `@Configuration` method | Class declaration |
| Who creates bean | You control the method body | Spring reflection |
| Third-party classes | Yes (can't annotate them) | No |
| Conditional logic | Easy | Need `@Conditional` |
| Method arguments | Auto-wired from context | N/A |

```java
// @Component – Spring auto-creates
@Component
public class EmailValidator {
    public boolean isValid(String email) { return email.contains("@"); }
}

// @Bean – you control creation (needed for third-party libs or complex setup)
@Configuration
public class AppConfig {

    // Third-party library class – can't add @Component to it
    @Bean
    public ObjectMapper objectMapper() {
        ObjectMapper mapper = new ObjectMapper();
        mapper.configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);
        mapper.registerModule(new JavaTimeModule());
        return mapper;
    }

    // Complex setup with dependencies
    @Bean
    public DataSource primaryDataSource(
            @Value("${db.url}") String url,
            @Value("${db.pool.size}") int poolSize) {
        HikariConfig config = new HikariConfig();
        config.setJdbcUrl(url);
        config.setMaximumPoolSize(poolSize);
        return new HikariDataSource(config);
    }

    // Conditional bean
    @Bean
    @ConditionalOnProperty(name = "feature.cache.enabled", havingValue = "true")
    public CacheManager redisCacheManager(RedisConnectionFactory factory) {
        return RedisCacheManager.builder(factory).build();
    }
}
```

---

### 12. AOP – Real Use Cases in Backend

**Aspect-Oriented Programming** separates cross-cutting concerns from business logic.

```java
// Without AOP – logging/security repeated everywhere
@Service
public class EmployeeService {
    public Employee findById(Long id) {
        log.info("Finding employee: {}", id);        // repeated
        checkPermission("READ_EMPLOYEE");             // repeated
        long start = System.currentTimeMillis();      // repeated
        try {
            return repo.findById(id).orElseThrow();
        } finally {
            log.info("Time: {}ms", System.currentTimeMillis() - start); // repeated
        }
    }
}

// WITH AOP – clean separation
@Aspect
@Component
public class LoggingAspect {

    // 1. Performance logging
    @Around("execution(* com.hrms.service.*.*(..))")
    public Object logExecutionTime(ProceedingJoinPoint pjp) throws Throwable {
        long start = System.currentTimeMillis();
        Object result = pjp.proceed();
        log.info("{} executed in {}ms",
            pjp.getSignature().getName(),
            System.currentTimeMillis() - start);
        return result;
    }

    // 2. Audit logging on @Transactional methods
    @AfterReturning(
        pointcut = "@annotation(org.springframework.transaction.annotation.Transactional)",
        returning = "result"
    )
    public void auditTransaction(JoinPoint jp, Object result) {
        auditRepo.save(new AuditLog(jp.getSignature().getName(), result));
    }

    // 3. Security check on custom annotation
    @Before("@annotation(requiresPermission)")
    public void checkPermission(RequiresPermission requiresPermission) {
        String permission = requiresPermission.value();
        if (!securityContext.hasPermission(permission)) {
            throw new AccessDeniedException("Required: " + permission);
        }
    }
}

// 4. Exception handling aspect
@Aspect
@Component
public class RetryAspect {
    @Around("@annotation(Retryable)")
    public Object retry(ProceedingJoinPoint pjp) throws Throwable {
        int attempts = 3;
        while (attempts-- > 0) {
            try {
                return pjp.proceed();
            } catch (TransientException e) {
                if (attempts == 0) throw e;
                Thread.sleep(1000);
            }
        }
        return null;
    }
}
```

**Real AOP uses:** `@Transactional`, `@Async`, `@Cacheable`, `@Secured`, `@Retryable` — all implemented via AOP.

---

### 13. Custom Annotations – Where and Why?

```java
// 1. Custom validation annotation
@Target({ElementType.FIELD})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = PanNumberValidator.class)
public @interface ValidPan {
    String message() default "Invalid PAN number format";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}

public class PanNumberValidator implements ConstraintValidator<ValidPan, String> {
    private static final Pattern PAN_PATTERN = Pattern.compile("[A-Z]{5}[0-9]{4}[A-Z]{1}");

    @Override
    public boolean isValid(String pan, ConstraintValidatorContext ctx) {
        return pan != null && PAN_PATTERN.matcher(pan).matches();
    }
}

// Usage:
public class EmployeeDTO {
    @ValidPan
    private String panNumber;
}

// 2. Permission annotation for AOP
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface RequiresRole {
    String value(); // "ADMIN", "HR_MANAGER", etc.
}

@RequiresRole("HR_MANAGER")
public void approveLeavRequest(Long requestId) { ... }

// 3. Rate limiting annotation
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface RateLimit {
    int requestsPerMinute() default 60;
    String key() default "default";
}

// 4. Idempotency annotation
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface Idempotent {
    int expirySeconds() default 86400;
}
```

---

### 14. Exception Translation in Spring

Spring translates technology-specific exceptions (JDBC, Hibernate) into a unified **DataAccessException** hierarchy, so your service layer doesn't need to know which persistence technology is used.

```java
// Without @Repository – exception leaks through
public class EmployeeRepoImpl {
    public Employee findById(Long id) throws SQLException { // leaks DB tech!
        // ...
    }
}

// With @Repository – exceptions translated
@Repository
public class EmployeeRepoImpl {
    public Employee findById(Long id) { // no throws needed
        // SQLIntegrityConstraintViolationException → DataIntegrityViolationException
        // SQLTimeoutException → QueryTimeoutException
        // DeadlockLoserDataAccessException for deadlocks
        // etc.
    }
}

// DataAccessException hierarchy (useful to catch in service layer):
// DataAccessException (root)
// ├── DataIntegrityViolationException  (constraint violations, duplicates)
// ├── QueryTimeoutException
// ├── DeadlockLoserDataAccessException
// ├── EmptyResultDataAccessException  (expected 1 row, got 0)
// └── NonTransientDataAccessException

// Service catches Spring abstraction, not DB-specific
@Service
public class EmployeeService {
    public Employee create(EmployeeDTO dto) {
        try {
            return repo.save(mapper.toEntity(dto));
        } catch (DataIntegrityViolationException e) {
            // handles duplicate email, FK violation, etc.
            throw new DuplicateEmployeeException("Email already exists");
        }
    }
}

// Global exception handling
@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDbIntegrity(DataIntegrityViolationException ex) {
        return ResponseEntity.status(409).body(new ErrorResponse("Data conflict: " + ex.getMessage()));
    }

    @ExceptionHandler(EmployeeNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(EmployeeNotFoundException ex) {
        return ResponseEntity.status(404).body(new ErrorResponse(ex.getMessage()));
    }
}
```

---

*Next: [05-spring-boot.md](./05-spring-boot.md)*
