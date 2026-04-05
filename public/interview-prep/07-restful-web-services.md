# RESTful Web Services – Interview Preparation

---

## MEDIUM QUESTIONS

---

### 1. REST Principles

REST (Representational State Transfer) has 6 architectural constraints:

```
1. CLIENT-SERVER SEPARATION
   UI (client) and data/logic (server) are independent.
   Client doesn't know how data is stored; server doesn't know UI.

2. STATELESSNESS
   Each request must contain ALL information needed to process it.
   Server doesn't store client session state.
   Authentication via JWT token in each request header.

3. CACHEABILITY
   Responses should declare if they're cacheable.
   HTTP caching headers: Cache-Control, ETag, Last-Modified.
   Reduces server load.

4. UNIFORM INTERFACE
   - Resource identification via URI (/employees/42)
   - Resource manipulation through representations (JSON/XML)
   - Self-descriptive messages (Content-Type header)
   - HATEOAS (links to related actions in response)

5. LAYERED SYSTEM
   Client doesn't know if it's talking to server, proxy, or load balancer.
   Enables API gateways, caches, security layers.

6. CODE ON DEMAND (optional)
   Server can send executable code to client (JavaScript).
```

---

### 2. HTTP Methods and Use Cases

| Method | Use Case | Body | Safe | Idempotent |
|---|---|---|---|---|
| GET | Retrieve resource | No | Yes | Yes |
| POST | Create resource | Yes | No | No |
| PUT | Replace resource fully | Yes | No | Yes |
| PATCH | Update partially | Yes | No | No (can be) |
| DELETE | Remove resource | No | No | Yes |
| HEAD | Check if resource exists (no body) | No | Yes | Yes |
| OPTIONS | Get supported methods (CORS preflight) | No | Yes | Yes |

```
REST URI design:
GET    /api/employees           → list all employees
GET    /api/employees/42        → get employee 42
POST   /api/employees           → create new employee
PUT    /api/employees/42        → replace employee 42
PATCH  /api/employees/42        → update specific fields of employee 42
DELETE /api/employees/42        → delete employee 42

Nested resources:
GET    /api/departments/5/employees       → employees in dept 5
POST   /api/departments/5/employees       → add employee to dept 5
DELETE /api/departments/5/employees/42    → remove employee 42 from dept 5

Action resources (non-CRUD):
POST   /api/employees/42/activate     → activate employee
POST   /api/employees/42/deactivate
POST   /api/loans/55/approve
POST   /api/employees/42/reset-password
```

---

### 3. PUT vs PATCH

```java
// PUT – FULL replacement (send all fields)
// PUT /api/employees/42
{
    "name": "John Doe",        // required
    "email": "john@co.com",    // required
    "salary": 55000,           // required
    "department": "IT"         // required
}
// If you omit "department" → it gets set to null!

// PATCH – PARTIAL update (send only changed fields)
// PATCH /api/employees/42
{
    "salary": 60000   // only update salary; name, email, dept unchanged
}

// Implementation:
@PutMapping("/{id}")
public EmployeeDTO replaceEmployee(@PathVariable Long id, @RequestBody @Valid EmployeeDTO dto) {
    // Load existing entity, replace ALL fields from dto
    Employee emp = empRepo.findById(id).orElseThrow();
    mapper.mapAll(dto, emp);  // overwrites all fields
    return mapper.toDTO(empRepo.save(emp));
}

@PatchMapping("/{id}")
public EmployeeDTO partialUpdate(@PathVariable Long id,
        @RequestBody Map<String, Object> updates) {
    Employee emp = empRepo.findById(id).orElseThrow();
    // Apply only provided fields
    if (updates.containsKey("salary")) {
        emp.setSalary((Double) updates.get("salary"));
    }
    if (updates.containsKey("department")) {
        emp.setDepartment((String) updates.get("department"));
    }
    return mapper.toDTO(empRepo.save(emp));
}

// OR use JSON Patch (RFC 6902) for structured partial updates
// PATCH /api/employees/42
// Content-Type: application/json-patch+json
[
    { "op": "replace", "path": "/salary", "value": 60000 },
    { "op": "add", "path": "/skills/-", "value": "Kubernetes" }
]
```

---

### 4. Statelessness – Why Important?

```
STATEFUL (sessions):
Request 1: Login → server creates Session{user=John} → returns sessionId
Request 2: Get data → sends sessionId → server looks up session → finds John

Problem:
- Session stored on Server A
- Request 2 routed to Server B by load balancer
- Server B has no session! → user must re-login
- Solution: sticky sessions or shared session store (complex)

STATELESS (JWT):
Request 1: Login → server returns JWT containing {user=John, roles=[HR]}
Request 2: Send JWT in header → any server can verify JWT → no server storage needed

Benefits:
✓ Any server can handle any request → horizontal scaling is trivial
✓ No server-side session storage → no session DB/Redis needed
✓ Easier to deploy → no session replication between servers
✓ Works naturally with microservices (each service validates JWT independently)
✓ REST/API Gateway friendly
```

```java
// Stateless JWT in Spring Boot
@Component
public class JwtFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain) throws IOException, ServletException {
        String token = extractToken(request);
        if (token != null && jwtUtil.validateToken(token)) {
            // All user info is in the token – no DB lookup needed
            String username = jwtUtil.extractUsername(token);
            List<String> roles = jwtUtil.extractRoles(token);
            UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(username, null, toAuthorities(roles));
            SecurityContextHolder.getContext().setAuthentication(auth);
        }
        chain.doFilter(request, response);
    }
}
```

---

### 5. HTTP Status Codes Explanation

```
2xx – SUCCESS
200 OK          – successful GET, PUT, PATCH
201 Created     – successful POST (include Location header with new resource URL)
202 Accepted    – async processing started (request accepted but not done yet)
204 No Content  – successful DELETE (or PUT with no body response)

3xx – REDIRECTION
301 Moved Permanently  – URL permanently changed
302 Found              – temporary redirect
304 Not Modified       – client cache is still valid (use your cached copy)

4xx – CLIENT ERROR
400 Bad Request        – malformed request, validation failed
401 Unauthorized       – not authenticated (no/invalid token)
403 Forbidden          – authenticated but no permission
404 Not Found          – resource doesn't exist
405 Method Not Allowed – POST when only GET allowed
409 Conflict           – duplicate data, version conflict
422 Unprocessable Entity – request understood but semantically invalid
429 Too Many Requests  – rate limit exceeded

5xx – SERVER ERROR
500 Internal Server Error – unhandled exception
502 Bad Gateway           – upstream service error
503 Service Unavailable   – server overloaded or down
504 Gateway Timeout       – upstream service took too long
```

```java
// Proper status code usage in Spring Boot
@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    @PostMapping
    public ResponseEntity<EmployeeDTO> create(@RequestBody @Valid EmployeeDTO dto) {
        EmployeeDTO created = service.create(dto);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
            .path("/{id}").buildAndExpand(created.getId()).toUri();
        return ResponseEntity.created(location).body(created); // 201 + Location header
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build(); // 204
    }

    @GetMapping("/{id}")
    public ResponseEntity<EmployeeDTO> getById(@PathVariable Long id) {
        return service.findById(id)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build()); // 404
    }
}
```

---

### 6. Pagination & Sorting APIs

```java
// Standard pagination parameters
// GET /api/employees?page=0&size=20&sort=lastName,asc&sort=salary,desc

@GetMapping
public ResponseEntity<Page<EmployeeDTO>> getEmployees(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size,
        @RequestParam(defaultValue = "id") String sortBy,
        @RequestParam(defaultValue = "ASC") String sortDir,
        @RequestParam(required = false) String department,
        @RequestParam(required = false) String status) {

    Sort sort = Sort.by(Sort.Direction.fromString(sortDir), sortBy);
    Pageable pageable = PageRequest.of(page, size, sort);

    Page<Employee> empPage = (department != null)
        ? empRepo.findByDepartmentAndStatus(department, status, pageable)
        : empRepo.findAll(pageable);

    return ResponseEntity.ok(empPage.map(mapper::toDTO));
}

// Response body includes pagination metadata (Spring Page):
{
  "content": [...],          // actual data
  "pageable": {
    "pageNumber": 0,
    "pageSize": 20,
    "sort": { "sorted": true, "orders": [{"property":"lastName","direction":"ASC"}] }
  },
  "totalElements": 250,      // total records
  "totalPages": 13,
  "last": false,
  "first": true,
  "size": 20,
  "number": 0
}

// Cursor-based pagination (for real-time data / large datasets)
// GET /api/feed?cursor=eyJpZCI6MTAwfQ==&size=20
@GetMapping("/feed")
public CursorPage<PostDTO> getFeed(
        @RequestParam(required = false) String cursor,
        @RequestParam(defaultValue = "20") int size) {
    Long lastId = cursor != null ? decodeCursor(cursor) : Long.MAX_VALUE;
    List<Post> posts = postRepo.findByIdLessThanOrderByIdDesc(lastId, PageRequest.of(0, size + 1));
    boolean hasMore = posts.size() > size;
    if (hasMore) posts.remove(size);
    String nextCursor = hasMore ? encodeCursor(posts.get(size - 1).getId()) : null;
    return new CursorPage<>(posts.stream().map(mapper::toDTO).toList(), nextCursor, hasMore);
}
```

---

### 7. Swagger vs Postman

| Feature | Swagger / OpenAPI | Postman |
|---|---|---|
| Purpose | API documentation + testing | API testing + collaboration |
| Auto-generated? | Yes (from annotations) | No (manual) |
| Interactive UI | Yes (try-it-out) | Yes (via GUI) |
| Code-first or design-first | Both | Test-first |
| Sharing | Via URL | Via collections |
| CI/CD integration | SpringDoc generates at build | Newman CLI |

```java
// SpringDoc (OpenAPI 3) in Spring Boot
<dependency>
    <groupId>org.springdoc</groupId>
    <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
    <version>2.3.0</version>
</dependency>
// Swagger UI available at: http://localhost:8080/swagger-ui.html
// OpenAPI spec at:         http://localhost:8080/v3/api-docs

@RestController
@Tag(name = "Employee Management", description = "APIs for managing employees")
public class EmployeeController {

    @Operation(
        summary = "Create employee",
        description = "Creates a new employee and returns the created resource",
        responses = {
            @ApiResponse(responseCode = "201", description = "Employee created"),
            @ApiResponse(responseCode = "400", description = "Validation failed"),
            @ApiResponse(responseCode = "409", description = "Email already exists")
        }
    )
    @PostMapping("/api/employees")
    public ResponseEntity<EmployeeDTO> create(
            @Parameter(description = "Employee data") @RequestBody @Valid EmployeeDTO dto) {
        return ResponseEntity.status(201).body(service.create(dto));
    }
}
```

---

## HARD QUESTIONS

---

### 8. REST vs SOAP – Enterprise Use Cases

| Feature | REST | SOAP |
|---|---|---|
| Protocol | HTTP | HTTP, SMTP, TCP |
| Format | JSON/XML/any | XML only |
| Standards | None (conventions) | WSDL, WS-* standards |
| Complexity | Simple | Complex |
| Security | HTTPS + JWT/OAuth | WS-Security |
| Transactions | Manual | WS-AtomicTransaction |
| Tooling | Widely supported | Enterprise-specific |

```
REST – use when:
✓ Mobile/web clients (lightweight JSON)
✓ Public APIs
✓ Microservices (speed, simplicity)
✓ Developer experience matters
Examples: Payment Gateway APIs, Social Media APIs, Cloud APIs

SOAP – use when:
✓ Banking/financial systems (ACID transactions, formal contracts)
✓ Government/enterprise integration (strict standards required)
✓ Legacy system integration (SAP, mainframes speak SOAP)
✓ WS-Security compliance required
Examples: SWIFT banking, insurance claim systems, ERP integration

Real-world: Banks expose SOAP internally + REST externally
Internal: SOAP for account transfers (ACID, formal contracts)
External: REST APIs for mobile banking apps
```

---

### 9. Idempotent vs Non-Idempotent APIs

```
IDEMPOTENT: Multiple identical requests → same result as one request

GET    /employees/42 → returns same employee (idempotent)
PUT    /employees/42 → replaces with same data (idempotent)
DELETE /employees/42 → first call deletes; second call returns 404 (still idempotent – state is "deleted")

NON-IDEMPOTENT:
POST /employees → each call creates a new employee (different result each time)
POST /payments  → each call charges money (MUST be made idempotent via idempotency key)

Making POST idempotent:
POST /api/payments
Idempotency-Key: abc-123
→ First call: processes payment, caches result
→ Second call with same key: returns cached result WITHOUT processing again
```

---

### 10. API Backward Compatibility Strategies

```java
// 1. Never remove fields (add new ones only)
// V1 Response:
{ "name": "John", "salary": 50000 }

// V2 Response (backward compatible):
{ "name": "John", "salary": 50000, "department": "IT" }  // added field
// Old clients ignore unknown fields (set Jackson's FAIL_ON_UNKNOWN_PROPERTIES=false)

// 2. Never change field types
// BAD: changing "salary" from number to string
{ "salary": "50,000" }  // breaks old clients expecting number

// 3. URL versioning for breaking changes
@GetMapping("/api/v1/employees/{id}") // keep running
@GetMapping("/api/v2/employees/{id}") // new version with breaking changes

// 4. Deprecation lifecycle
// Mark old endpoint: respond with Deprecation: true header
// Keep old version running for 6-12 months
// Communicate sunset date to consumers

// 5. Consumer-driven contract testing (Pact)
// Consumers define what they expect from API
// Providers verify they meet those contracts
// → Breaking changes detected before deployment

// 6. Tolerant Reader Pattern
// Client only reads fields it cares about
// Ignores additional fields in responses
@JsonIgnoreProperties(ignoreUnknown = true)  // Jackson annotation
public class EmployeeDTO { ... }
```

---

### 11. Rate Limiting – How to Implement?

```java
// Method 1: Spring + Redis (Token Bucket / Leaky Bucket)
// Using Resilience4j RateLimiter
@Bean
public RateLimiter loginRateLimiter() {
    RateLimiterConfig config = RateLimiterConfig.custom()
        .limitRefreshPeriod(Duration.ofMinutes(1))
        .limitForPeriod(10)           // 10 requests per minute
        .timeoutDuration(Duration.ZERO)
        .build();
    return RateLimiter.of("loginEndpoint", config);
}

@PostMapping("/login")
@RateLimiter(name = "loginEndpoint", fallbackMethod = "loginRateLimitFallback")
public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest req) { ... }

public ResponseEntity<AuthResponse> loginRateLimitFallback(
        LoginRequest req, RequestNotPermitted ex) {
    return ResponseEntity.status(429)
        .header("Retry-After", "60")
        .body(new AuthResponse("Too many attempts. Try after 60 seconds."));
}

// Method 2: Spring Cloud Gateway (API level)
spring:
  cloud:
    gateway:
      routes:
        - id: employee-service
          filters:
            - name: RequestRateLimiter
              args:
                redis-rate-limiter.replenishRate: 100    # tokens per second
                redis-rate-limiter.burstCapacity: 200    # max burst
                redis-rate-limiter.requestedTokens: 1    # tokens per request
                key-resolver: "#{@userKeyResolver}"      # per-user limit

// Method 3: Custom filter with Redis
@Component
public class RateLimitFilter extends OncePerRequestFilter {
    @Autowired private RedisTemplate<String, Integer> redis;

    @Override
    protected void doFilterInternal(HttpServletRequest req,
                                    HttpServletResponse res,
                                    FilterChain chain) throws IOException, ServletException {
        String clientIp = req.getRemoteAddr();
        String key = "rate_limit:" + clientIp;

        Long count = redis.opsForValue().increment(key);
        if (count == 1) {
            redis.expire(key, Duration.ofMinutes(1));
        }
        if (count > 100) { // 100 requests per minute
            res.setStatus(429);
            res.getWriter().write("{\"error\":\"Rate limit exceeded\"}");
            return;
        }
        chain.doFilter(req, res);
    }
}
```

---

### 12. Security Best Practices for REST APIs

```java
// 1. Always use HTTPS (TLS 1.2+)
// 2. JWT for stateless auth
// 3. OAuth2 for third-party access
// 4. Validate all inputs
@PostMapping("/employees")
public ResponseEntity<?> create(@RequestBody @Valid EmployeeDTO dto) { }
// @Valid triggers Bean Validation – blocks XSS, injection at input level

// 5. Never expose internal IDs in URLs (use UUIDs)
// BAD:  GET /employees/1, /employees/2 → enumeration attack
// GOOD: GET /employees/a3f7b2c1-4d8e-9f0a-b1c2-d3e4f5a6b7c8

// 6. Rate limiting (see above)

// 7. CORS – only allow known origins
@Bean
public CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration config = new CorsConfiguration();
    config.setAllowedOrigins(List.of("https://hrms.company.com"));
    config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE"));
    config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
    config.setAllowCredentials(true);
    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/**", config);
    return source;
}

// 8. Security headers
@Bean
public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
    http.headers(headers -> headers
        .frameOptions(fo -> fo.deny())                    // no iframing
        .xssProtection(xss -> xss.enable())               // XSS protection
        .contentSecurityPolicy(csp -> csp.policyDirectives("default-src 'self'"))
        .httpStrictTransportSecurity(hsts -> hsts.maxAgeInSeconds(31536000))
    );
    return http.build();
}

// 9. Avoid sensitive data in URLs
// BAD:  GET /users?password=secret123
// GOOD: POST /auth/login with body

// 10. Audit log all sensitive operations
@Around("@annotation(Audited)")
public Object auditMethod(ProceedingJoinPoint pjp) throws Throwable {
    Object result = pjp.proceed();
    auditLog.save(currentUser(), pjp.getSignature().getName(), now());
    return result;
}
```

---

### 13. Designing APIs for High-Traffic Systems

```
Design principles for 1M+ RPM:

1. STATELESS + HORIZONTAL SCALING
   - JWT (no session) → scale to N servers
   - Load balancer distributes evenly

2. CACHING
   - CDN for static content
   - Redis for hot data (employee profiles, lookup tables)
   - HTTP Cache-Control headers for browsers
   - ETag for conditional GETs

3. ASYNC for non-critical paths
   - POST /notification → queue in Kafka → return 202 Accepted
   - Don't make user wait for email to send

4. DATABASE OPTIMIZATION
   - Read replicas for GET endpoints
   - Connection pooling (HikariCP)
   - Query optimization + indexes

5. PAGINATION – never return unbounded results
   - Always have page/size limits (max 100 per page)

6. RATE LIMITING – protect against abuse

7. CIRCUIT BREAKERS – prevent cascading failures

8. COMPRESSION
   - gzip/brotli compression for responses
```

```java
// Cache-Control headers
@GetMapping("/employees/{id}")
public ResponseEntity<EmployeeDTO> getById(@PathVariable Long id) {
    EmployeeDTO emp = service.findById(id);
    return ResponseEntity.ok()
        .cacheControl(CacheControl.maxAge(5, TimeUnit.MINUTES).cachePublic())
        .eTag(String.valueOf(emp.hashCode()))
        .body(emp);
}

// Redis caching with Spring
@Cacheable(value = "employees", key = "#id", unless = "#result == null")
public EmployeeDTO findById(Long id) { return mapper.toDTO(empRepo.findById(id).orElseThrow()); }

@CacheEvict(value = "employees", key = "#dto.id")
public EmployeeDTO update(EmployeeDTO dto) { ... }
```

---

### 14. Handling Partial Failures in API Chains

```java
// Problem: API calls A → B → C → D
// If C fails, what to return?

// Strategy 1: Fail fast (simple, safe)
@GetMapping("/employee-dashboard/{id}")
public ResponseEntity<Dashboard> getDashboard(@PathVariable Long id) {
    Employee emp = empService.findById(id); // if fails → 503
    Payroll payroll = payrollService.findByEmp(id); // if fails → 503
    return ResponseEntity.ok(new Dashboard(emp, payroll));
}

// Strategy 2: Partial response (graceful degradation)
@GetMapping("/employee-dashboard/{id}")
public ResponseEntity<Dashboard> getDashboard(@PathVariable Long id) {
    Dashboard dashboard = new Dashboard();

    try { dashboard.setEmployee(empService.findById(id)); }
    catch (Exception e) { dashboard.addError("employee", "Service unavailable"); }

    try { dashboard.setPayroll(payrollService.findByEmp(id)); }
    catch (Exception e) { dashboard.addError("payroll", "Service unavailable"); }

    try { dashboard.setAttendance(attendanceService.findByEmp(id)); }
    catch (Exception e) { dashboard.addError("attendance", "Service unavailable"); }

    // Return 200 with partial data + error map
    return ResponseEntity.ok(dashboard);
}

// Strategy 3: Parallel with CompletableFuture + graceful degradation
@GetMapping("/employee-dashboard/{id}")
public Dashboard getDashboard(@PathVariable Long id) {
    CompletableFuture<Employee> empF = CompletableFuture
        .supplyAsync(() -> empService.findById(id))
        .exceptionally(e -> Employee.unknown());

    CompletableFuture<Payroll> payrollF = CompletableFuture
        .supplyAsync(() -> payrollService.findByEmp(id))
        .exceptionally(e -> Payroll.empty());

    CompletableFuture.allOf(empF, payrollF).join();
    return new Dashboard(empF.join(), payrollF.join());
}
```

---

*Next: [08-kafka.md](./08-kafka.md)*
