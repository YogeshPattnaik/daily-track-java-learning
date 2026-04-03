# ☕ Day 25 — Advanced Logging, Error Handling & Production Improvements

> **Week:** 4 of 4 | **Phase:** Advanced + Production
> **Date:** April 27, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Elevate your application to production quality with proper logging, structured error responses, and performance improvements.

---

## 🌅 Morning Block — Production Logging (1.5 hrs)

### Structured Logging with MDC (Mapped Diagnostic Context)

MDC lets you attach context (like userId, requestId) to every log line automatically:

```java
import org.slf4j.MDC;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.UUID;

@Component
public class RequestLoggingFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(RequestLoggingFilter.class);

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain)
            throws ServletException, IOException {

        long startTime = System.currentTimeMillis();

        // Generate unique request ID
        String requestId = UUID.randomUUID().toString().substring(0, 8);

        // Add to MDC — appears in ALL log lines for this request
        MDC.put("requestId", requestId);
        MDC.put("method", request.getMethod());
        MDC.put("uri", request.getRequestURI());

        // Add to response headers too
        response.setHeader("X-Request-Id", requestId);

        log.info("→ {} {}", request.getMethod(), request.getRequestURI());

        try {
            chain.doFilter(request, response);
        } finally {
            long elapsed = System.currentTimeMillis() - startTime;
            log.info("← {} {} | Status: {} | {}ms",
                request.getMethod(), request.getRequestURI(),
                response.getStatus(), elapsed);
            MDC.clear(); // Always clear MDC!
        }
    }
}
```

**Update logging pattern in application.properties:**
```properties
logging.pattern.console=%d{HH:mm:ss.SSS} [%thread] [%X{requestId}] %-5level %logger{36} - %msg%n
logging.pattern.file=%d{yyyy-MM-dd HH:mm:ss.SSS} [%X{requestId}] %-5level %logger{36} - %msg%n
```

Now every log line shows the requestId — essential for debugging!

---

## 💻 Main Block — Production Improvements (3.5 hrs)

### 1. Request/Response Logging Interceptor

```java
@Component
public class ApiLoggingInterceptor implements HandlerInterceptor {

    private static final Logger log = LoggerFactory.getLogger(ApiLoggingInterceptor.class);

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response,
                              Object handler) {
        log.debug("API Request: {} {} | RemoteAddr: {}",
            request.getMethod(), request.getRequestURI(), request.getRemoteAddr());
        return true;
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response,
                                Object handler, Exception ex) {
        if (ex != null) {
            log.error("Unhandled exception for {} {}: {}",
                request.getMethod(), request.getRequestURI(), ex.getMessage());
        }
    }
}

// Register interceptor
@Configuration
public class WebConfig implements WebMvcConfigurer {
    private final ApiLoggingInterceptor loggingInterceptor;

    public WebConfig(ApiLoggingInterceptor loggingInterceptor) {
        this.loggingInterceptor = loggingInterceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(loggingInterceptor)
            .addPathPatterns("/api/**");
    }
}
```

---

### 2. Improved Global Exception Handler

```java
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(e ->
            fieldErrors.put(e.getField(), e.getDefaultMessage()));

        log.warn("Validation failed: {}", fieldErrors);
        return buildError(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
            "Request validation failed", fieldErrors);
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(ResourceNotFoundException ex) {
        log.warn("Resource not found: {}", ex.getMessage());
        return buildError(HttpStatus.NOT_FOUND, "NOT_FOUND", ex.getMessage(), null);
    }

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ErrorResponse> handleBusiness(BusinessException ex) {
        HttpStatus status = ex.getCode().equals("DUPLICATE_EMAIL")
            ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST;
        return buildError(status, ex.getCode(), ex.getMessage(), null);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> handleAccessDenied(AccessDeniedException ex) {
        return buildError(HttpStatus.FORBIDDEN, "FORBIDDEN",
            "You don't have permission to perform this action", null);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGeneral(Exception ex,
                                                        HttpServletRequest request) {
        log.error("Unexpected error at {} {}: {}",
            request.getMethod(), request.getRequestURI(), ex.getMessage(), ex);
        return buildError(HttpStatus.INTERNAL_SERVER_ERROR, "SERVER_ERROR",
            "An unexpected error occurred. Contact support.", null);
    }

    private ResponseEntity<ErrorResponse> buildError(HttpStatus status, String code,
                                                      String message, Map<String, String> details) {
        ErrorResponse error = ErrorResponse.builder()
            .status(status.value())
            .code(code)
            .message(message)
            .details(details)
            .timestamp(LocalDateTime.now().toString())
            .requestId(MDC.get("requestId"))
            .build();
        return ResponseEntity.status(status).body(error);
    }
}
```

---

### 3. Caching (Performance)

```xml
<!-- Add to pom.xml -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-cache</artifactId>
</dependency>
```

```java
// Enable caching
@SpringBootApplication
@EnableCaching
public class Application { ... }

// Use in service
@Service
public class TagService {

    @Cacheable("tags") // caches result, avoids DB on repeated calls
    public List<TagResponse> getAllTags() {
        return tagRepository.findAll().stream()
            .map(TagMapper::toResponse)
            .collect(Collectors.toList());
    }

    @CacheEvict(value = "tags", allEntries = true) // clear cache when data changes
    public TagResponse createTag(String name) {
        Tag tag = tagRepository.save(new Tag(name));
        return TagMapper.toResponse(tag);
    }

    @Cacheable(value = "userProfile", key = "#id") // cache per ID
    public UserResponse getUserProfile(Long id) {
        return UserMapper.toResponse(userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User", id)));
    }

    @CacheEvict(value = "userProfile", key = "#id")
    public UserResponse updateUser(Long id, UpdateUserRequest request) {
        // ... update logic — cache will be cleared
    }
}
```

---

### 4. Input Sanitization

```java
@Component
public class InputSanitizer {

    // Remove HTML tags to prevent XSS
    public String sanitize(String input) {
        if (input == null) return null;
        return input.replaceAll("<[^>]*>", "").trim();
    }

    // Sanitize before saving
    public String sanitizeAndTrim(String input, int maxLength) {
        if (input == null) return null;
        String sanitized = sanitize(input);
        return sanitized.length() > maxLength
            ? sanitized.substring(0, maxLength) : sanitized;
    }
}
```

---

### 5. Rate Limiting (Simple)

```java
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RateLimiter {

    private final Map<String, int[]> requestCounts = new ConcurrentHashMap<>();

    public boolean isAllowed(String ipAddress, int maxRequests, long windowMs) {
        long now = System.currentTimeMillis();
        requestCounts.compute(ipAddress, (ip, data) -> {
            if (data == null || now - data[1] > windowMs) {
                return new int[]{1, (int) now}; // reset window
            }
            data[0]++;
            return data;
        });
        return requestCounts.get(ipAddress)[0] <= maxRequests;
    }
}

// Use in filter or controller
@PostMapping("/login")
public ResponseEntity<?> login(@RequestBody LoginRequest request,
                                HttpServletRequest httpRequest) {
    String ip = httpRequest.getRemoteAddr();
    if (!rateLimiter.isAllowed(ip, 10, 60000)) { // 10 requests per minute
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
            .body(new ErrorResponse(429, "RATE_LIMIT", "Too many requests. Try later."));
    }
    // ... login logic
}
```

---

### 6. API Response Compression

```properties
# application.properties — enable Gzip compression
server.compression.enabled=true
server.compression.mime-types=application/json,application/xml,text/html
server.compression.min-response-size=1024
```

---

### 7. Health Check Endpoint (Custom)

```java
@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final UserRepository userRepository;
    private final DataSource dataSource;

    public HealthController(UserRepository userRepository, DataSource dataSource) {
        this.userRepository = userRepository;
        this.dataSource = dataSource;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> health() {
        Map<String, Object> health = new LinkedHashMap<>();
        health.put("status", "UP");
        health.put("timestamp", LocalDateTime.now().toString());

        // Check DB connectivity
        try (Connection conn = dataSource.getConnection()) {
            health.put("database", "UP");
            health.put("userCount", userRepository.count());
        } catch (SQLException e) {
            health.put("database", "DOWN");
            health.put("dbError", e.getMessage());
        }

        return ResponseEntity.ok(health);
    }
}
```

---

## ✅ Day 25 Checklist

- [ ] Added RequestLoggingFilter with MDC
- [ ] Log pattern includes requestId
- [ ] All requests/responses are logged with timing
- [ ] GlobalExceptionHandler includes requestId in errors
- [ ] Added caching with @Cacheable and @CacheEvict
- [ ] Created input sanitizer
- [ ] Added simple rate limiting to login
- [ ] Enabled Gzip compression
- [ ] Custom health check endpoint
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 26
**Topic:** Testing basics + Postman collections + API documentation
