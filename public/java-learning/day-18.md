# ☕ Day 18 — Service Layer & Clean Architecture

> **Week:** 3 of 4 | **Phase:** Database + Real Backend
> **Date:** April 20, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Build a well-structured, production-quality service layer with clean architecture principles. Understand how to organize code for maintainability.

---

## 🌅 Morning Block — Clean Architecture in Spring Boot (1.5 hrs)

### The Rules of Each Layer

```
┌─────────────────────────────┐
│     Controller (API)        │ ← Only handles HTTP in/out
│  - Validates request format │   No business logic here!
│  - Delegates to service     │
│  - Returns HTTP responses   │
└─────────────┬───────────────┘
              │ calls
┌─────────────▼───────────────┐
│      Service (Logic)        │ ← Business logic lives here
│  - Validates business rules │
│  - Orchestrates operations  │
│  - Throws domain exceptions │
│  - Coordinates repositories │
└─────────────┬───────────────┘
              │ calls
┌─────────────▼───────────────┐
│    Repository (Data)        │ ← Only data access
│  - CRUD operations          │   No business logic!
│  - Query methods            │
│  - @Query annotations       │
└─────────────┬───────────────┘
              │ reads/writes
┌─────────────▼───────────────┐
│        Database             │
└─────────────────────────────┘
```

---

### Package Structure Best Practice

```
com.learning.blogapi/
├── controller/
│   ├── UserController.java
│   └── PostController.java
├── service/
│   ├── UserService.java          ← interface
│   ├── impl/
│   │   └── UserServiceImpl.java  ← implementation
│   └── PostService.java
├── repository/
│   ├── UserRepository.java
│   └── PostRepository.java
├── entity/
│   ├── User.java
│   └── Post.java
├── dto/
│   ├── request/
│   │   ├── CreateUserRequest.java
│   │   └── CreatePostRequest.java
│   └── response/
│       ├── UserResponse.java
│       └── PostResponse.java
├── mapper/
│   ├── UserMapper.java
│   └── PostMapper.java
├── exception/
│   ├── UserNotFoundException.java
│   ├── PostNotFoundException.java
│   └── GlobalExceptionHandler.java
└── config/
    └── AppConfig.java
```

---

## 💻 Main Block — Production-Quality Service (3.5 hrs)

### Complete Service with All Patterns

```java
// Service Interface
public interface UserService {
    UserResponse createUser(CreateUserRequest request);
    UserResponse getUserById(Long id);
    UserResponse getUserByEmail(String email);
    List<UserResponse> getAllUsers(boolean activeOnly);
    List<UserResponse> searchUsers(String keyword);
    UserResponse updateUser(Long id, UpdateUserRequest request);
    UserResponse changeUserRole(Long id, String newRole);
    void deactivateUser(Long id);
    void reactivateUser(Long id);
    void deleteUser(Long id);
    Map<String, Object> getUserStats();
}

// Service Implementation
@Service
@Transactional
public class UserServiceImpl implements UserService {

    private static final Logger log = LoggerFactory.getLogger(UserServiceImpl.class);

    private static final List<String> VALID_ROLES = List.of("USER", "ADMIN", "MANAGER");

    private final UserRepository userRepository;

    public UserServiceImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserResponse createUser(CreateUserRequest request) {
        log.info("Creating user: email={}", request.getEmail());
        validateCreateRequest(request);

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateEmailException("Email already registered: " + request.getEmail());
        }

        User user = UserMapper.toEntity(request);
        user.setPassword(hashPassword(request.getPassword()));

        User saved = userRepository.save(user);
        log.info("User created: id={}", saved.getId());
        return UserMapper.toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getUserById(Long id) {
        return UserMapper.toResponse(
            userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException("User not found with id: " + id))
        );
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getUserByEmail(String email) {
        return UserMapper.toResponse(
            userRepository.findByEmail(email)
                .orElseThrow(() -> new UserNotFoundException("User not found: " + email))
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers(boolean activeOnly) {
        List<User> users = activeOnly
            ? userRepository.findByActive(true)
            : userRepository.findAll();
        return users.stream().map(UserMapper::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserResponse> searchUsers(String keyword) {
        if (keyword == null || keyword.trim().isEmpty()) {
            return getAllUsers(false);
        }
        return userRepository.searchUsers(keyword.trim()).stream()
            .map(UserMapper::toResponse)
            .collect(Collectors.toList());
    }

    @Override
    public UserResponse updateUser(Long id, UpdateUserRequest request) {
        User user = getUserEntity(id);

        if (request.getName() != null && !request.getName().isBlank()) {
            user.setName(request.getName());
        }

        // Email update requires uniqueness check
        if (request.getEmail() != null && !request.getEmail().equals(user.getEmail())) {
            if (userRepository.existsByEmail(request.getEmail())) {
                throw new DuplicateEmailException("Email already taken: " + request.getEmail());
            }
            user.setEmail(request.getEmail());
        }

        if (request.getDepartment() != null) {
            user.setDepartment(request.getDepartment());
        }

        return UserMapper.toResponse(userRepository.save(user));
    }

    @Override
    public UserResponse changeUserRole(Long id, String newRole) {
        if (!VALID_ROLES.contains(newRole.toUpperCase())) {
            throw new IllegalArgumentException("Invalid role: " + newRole +
                ". Valid roles: " + VALID_ROLES);
        }
        User user = getUserEntity(id);
        user.setRole(newRole.toUpperCase());
        log.info("User {} role changed to {}", id, newRole);
        return UserMapper.toResponse(userRepository.save(user));
    }

    @Override
    public void deactivateUser(Long id) {
        User user = getUserEntity(id);
        if (!user.isActive()) {
            throw new IllegalStateException("User is already inactive: " + id);
        }
        user.setActive(false);
        userRepository.save(user);
        log.info("User {} deactivated", id);
    }

    @Override
    public void reactivateUser(Long id) {
        User user = getUserEntity(id);
        if (user.isActive()) {
            throw new IllegalStateException("User is already active: " + id);
        }
        user.setActive(true);
        userRepository.save(user);
        log.info("User {} reactivated", id);
    }

    @Override
    public void deleteUser(Long id) {
        User user = getUserEntity(id);
        userRepository.delete(user);
        log.info("User {} deleted permanently", id);
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getUserStats() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("total", userRepository.count());
        stats.put("active", userRepository.countByActive(true));
        stats.put("inactive", userRepository.countByActive(false));

        // Role breakdown
        Map<String, Long> byRole = new LinkedHashMap<>();
        for (String role : VALID_ROLES) {
            byRole.put(role, userRepository.countByRole(role));
        }
        stats.put("byRole", byRole);

        return stats;
    }

    // ====== Private helpers ======

    private User getUserEntity(Long id) {
        return userRepository.findById(id)
            .orElseThrow(() -> new UserNotFoundException("User not found with id: " + id));
    }

    private void validateCreateRequest(CreateUserRequest request) {
        List<String> errors = new ArrayList<>();

        if (request.getName() == null || request.getName().isBlank()) {
            errors.add("Name is required");
        }
        if (request.getEmail() == null || !request.getEmail().contains("@")) {
            errors.add("Valid email is required");
        }
        if (request.getPassword() == null || request.getPassword().length() < 6) {
            errors.add("Password must be at least 6 characters");
        }

        if (!errors.isEmpty()) {
            throw new ValidationException(errors);
        }
    }

    private String hashPassword(String raw) {
        return "hashed_" + raw; // BCryptPasswordEncoder in Week 4!
    }
}
```

---

### Custom ValidationException

```java
import java.util.List;

public class ValidationException extends RuntimeException {
    private final List<String> errors;

    public ValidationException(List<String> errors) {
        super("Validation failed: " + String.join(", ", errors));
        this.errors = errors;
    }

    public List<String> getErrors() { return errors; }
}
```

---

### Updated Global Exception Handler

```java
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(UserNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(UserNotFoundException ex) {
        log.warn("Not found: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(new ErrorResponse("NOT_FOUND", ex.getMessage()));
    }

    @ExceptionHandler(DuplicateEmailException.class)
    public ResponseEntity<ErrorResponse> handleDuplicate(DuplicateEmailException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
            .body(new ErrorResponse("CONFLICT", ex.getMessage()));
    }

    @ExceptionHandler(ValidationException.class)
    public ResponseEntity<ValidationErrorResponse> handleValidation(ValidationException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
            .body(new ValidationErrorResponse("VALIDATION_ERROR", ex.getErrors()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleIllegalArg(IllegalArgumentException ex) {
        return ResponseEntity.badRequest()
            .body(new ErrorResponse("BAD_REQUEST", ex.getMessage()));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ErrorResponse> handleIllegalState(IllegalStateException ex) {
        return ResponseEntity.badRequest()
            .body(new ErrorResponse("BAD_REQUEST", ex.getMessage()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGeneral(Exception ex) {
        log.error("Unexpected error: {}", ex.getMessage(), ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(new ErrorResponse("SERVER_ERROR", "An unexpected error occurred"));
    }
}

// ErrorResponse.java
public class ErrorResponse {
    private String code;
    private String message;
    private String timestamp;

    public ErrorResponse(String code, String message) {
        this.code = code;
        this.message = message;
        this.timestamp = LocalDateTime.now().toString();
    }
    // getters...
}

// ValidationErrorResponse.java
public class ValidationErrorResponse extends ErrorResponse {
    private List<String> errors;

    public ValidationErrorResponse(String code, List<String> errors) {
        super(code, "Validation failed");
        this.errors = errors;
    }
    public List<String> getErrors() { return errors; }
}
```

---

## ✅ Day 18 Checklist

- [ ] Understand Service Interface + Impl pattern
- [ ] Wrote business validation in service (not controller)
- [ ] Used @Transactional and @Transactional(readOnly = true)
- [ ] Threw proper custom exceptions from service
- [ ] Created ValidationException with multiple errors
- [ ] Updated GlobalExceptionHandler with all exception types
- [ ] Clean package structure (entity/dto/mapper/service/repository)
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 19
**Topic:** Bean Validation with @Valid, @NotNull, @Size + Complete exception handling
