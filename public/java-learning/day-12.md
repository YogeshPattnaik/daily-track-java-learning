# ☕ Day 12 — Configuration, Application Properties & Logging

> **Week:** 2 of 4 | **Phase:** Spring Boot Core
> **Date:** April 14, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Master Spring Boot configuration and logging — essential for real applications. Configure your app for different environments (dev, prod) and add proper logging.

---

## 🌅 Morning Block — Configuration (1.5 hrs)

### application.properties

```properties
# src/main/resources/application.properties

# Server configuration
server.port=8080
server.servlet.context-path=/api

# Application name
spring.application.name=user-management-api

# Logging
logging.level.root=INFO
logging.level.com.learning=DEBUG
logging.level.org.springframework.web=DEBUG
logging.file.name=logs/app.log
logging.pattern.console=%d{yyyy-MM-dd HH:mm:ss} [%thread] %-5level %logger{36} - %msg%n

# Jackson
spring.jackson.serialization.indent_output=true
spring.jackson.default-property-inclusion=non_null
spring.jackson.time-zone=Asia/Kolkata

# Custom application properties
app.name=User Management System
app.version=1.0.0
app.max-users=1000
app.default-role=USER
```

---

### Reading Custom Properties in Code

```java
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class AppConfig {

    @Value("${app.name}")
    private String appName;

    @Value("${app.version}")
    private String version;

    @Value("${app.max-users:500}") // 500 = default if not in properties
    private int maxUsers;

    @Value("${app.default-role:USER}")
    private String defaultRole;

    public String getAppName() { return appName; }
    public String getVersion() { return version; }
    public int getMaxUsers() { return maxUsers; }
    public String getDefaultRole() { return defaultRole; }
}
```

**Better approach — Typed Configuration Properties:**
```java
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "app") // binds all properties starting with "app."
public class AppProperties {
    private String name;
    private String version;
    private int maxUsers = 500;
    private String defaultRole = "USER";

    // Getters and Setters required!
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getVersion() { return version; }
    public void setVersion(String version) { this.version = version; }
    public int getMaxUsers() { return maxUsers; }
    public void setMaxUsers(int maxUsers) { this.maxUsers = maxUsers; }
    public String getDefaultRole() { return defaultRole; }
    public void setDefaultRole(String defaultRole) { this.defaultRole = defaultRole; }
}
```

```java
// Use it in any Spring bean
@Service
public class UserService {
    private final AppProperties appProperties;

    public UserService(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    public User createUser(CreateUserRequest request) {
        // Use config
        String defaultRole = appProperties.getDefaultRole();
        int maxUsers = appProperties.getMaxUsers();
        // ...
    }
}
```

---

### Spring Profiles (Dev/Prod/Test)

Create different config files per environment:

```
src/main/resources/
├── application.properties          ← Common config
├── application-dev.properties      ← Development
├── application-prod.properties     ← Production
└── application-test.properties     ← Testing
```

```properties
# application.properties (common)
spring.application.name=user-api
app.name=User Management API

# application-dev.properties
server.port=8080
logging.level.root=DEBUG
app.max-users=100

# application-prod.properties
server.port=80
logging.level.root=WARN
app.max-users=100000
```

**Activate a profile:**
```properties
# application.properties
spring.profiles.active=dev
```

Or via command line:
```bash
java -jar myapp.jar --spring.profiles.active=prod
```

---

## 💻 Main Block — Logging (3.5 hrs)

### Using SLF4J Logger (Standard in Spring Boot)

```java
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class UserService {

    // Create logger — one per class
    private static final Logger log = LoggerFactory.getLogger(UserService.class);

    public UserResponse createUser(CreateUserRequest request) {
        log.info("Creating user with email: {}", request.getEmail()); // {} = placeholder

        if (existsByEmail(request.getEmail())) {
            log.warn("Attempt to create user with existing email: {}", request.getEmail());
            throw new RuntimeException("Email already exists");
        }

        User saved = repository.save(toEntity(request));
        log.debug("User created successfully: id={}, name={}", saved.getId(), saved.getName());

        return toResponse(saved);
    }

    public void deleteUser(int id) {
        log.info("Deleting user with id: {}", id);
        boolean deleted = repository.delete(id);

        if (deleted) {
            log.info("User {} deleted successfully", id);
        } else {
            log.warn("Attempted to delete non-existent user: {}", id);
        }
    }
}
```

### Log Levels (in order of severity):
```
TRACE → DEBUG → INFO → WARN → ERROR
```

```java
log.trace("Very detailed - usually disabled");
log.debug("Debugging info - dev only");
log.info("Normal operations - what's happening");
log.warn("Something suspicious but not broken");
log.error("Something failed");

// Log with exception
try {
    // risky operation
} catch (Exception e) {
    log.error("Failed to process request for user {}: {}", userId, e.getMessage(), e);
    // Last 'e' adds full stack trace
}
```

### Using Lombok @Slf4j (Optional but common)

If you add Lombok dependency, you can skip the logger line:
```xml
<!-- pom.xml -->
<dependency>
    <groupId>org.projectlombok</groupId>
    <artifactId>lombok</artifactId>
    <optional>true</optional>
</dependency>
```

```java
import lombok.extern.slf4j.Slf4j;

@Slf4j  // generates: private static final Logger log = LoggerFactory.getLogger(...)
@Service
public class UserService {
    public void createUser() {
        log.info("Creating user..."); // log is available!
    }
}
```

---

### Complete Example with Logging Throughout

```java
@RestController
@RequestMapping("/api/users")
public class UserController {

    private static final Logger log = LoggerFactory.getLogger(UserController.class);
    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAll(
            @RequestParam(required = false) String role) {
        log.info("GET /api/users - role filter: {}", role);

        List<UserResponse> users = role != null
            ? userService.getUsersByRole(role)
            : userService.getAllUsers();

        log.debug("Returning {} users", users.size());
        return ResponseEntity.ok(new ApiResponse<>(true, "Success", users));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserResponse>> create(@RequestBody CreateUserRequest req) {
        log.info("POST /api/users - creating user: {}", req.getEmail());
        try {
            UserResponse created = userService.createUser(req);
            log.info("User created successfully: id={}", created.getId());
            return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(true, "Created", created));
        } catch (RuntimeException e) {
            log.warn("Failed to create user: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ApiResponse<>(false, e.getMessage(), null));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable int id) {
        log.info("DELETE /api/users/{}", id);
        boolean deleted = userService.deleteUser(id);
        if (deleted) {
            log.info("User {} deleted", id);
            return ResponseEntity.ok(new ApiResponse<>(true, "Deleted", null));
        }
        log.warn("User {} not found for deletion", id);
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(new ApiResponse<>(false, "Not found", null));
    }
}
```

---

### Status/Health Endpoint

Add Spring Actuator for app monitoring:

```xml
<!-- pom.xml -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>
```

```properties
# application.properties
management.endpoints.web.exposure.include=health,info,metrics
management.endpoint.health.show-details=always
info.app.name=User Management API
info.app.version=1.0.0
```

Test:
- `GET /actuator/health` → `{"status": "UP"}`
- `GET /actuator/info` → app info

---

### App Info Endpoint (Custom)

```java
@RestController
@RequestMapping("/api")
public class AppController {

    private final AppProperties appProperties;

    public AppController(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    @GetMapping("/info")
    public ResponseEntity<Map<String, Object>> appInfo() {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("name", appProperties.getName());
        info.put("version", appProperties.getVersion());
        info.put("status", "running");
        info.put("timestamp", LocalDateTime.now().toString());
        return ResponseEntity.ok(info);
    }
}
```

---

## ✅ Day 12 Checklist

- [ ] Configured application.properties fully
- [ ] Used @Value to inject properties
- [ ] Used @ConfigurationProperties for typed config
- [ ] Created dev and prod profile files
- [ ] Added SLF4J logging to Controller
- [ ] Added SLF4J logging to Service
- [ ] Know all 5 log levels (TRACE/DEBUG/INFO/WARN/ERROR)
- [ ] Added Spring Actuator
- [ ] Created /api/info endpoint
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 13
**Topic:** Full CRUD API with in-memory storage — put it all together!
