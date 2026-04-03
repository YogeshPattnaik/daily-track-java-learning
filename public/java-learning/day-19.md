# ☕ Day 19 — Validation (@Valid) + Global Exception Handling

> **Week:** 3 of 4 | **Phase:** Database + Real Backend
> **Date:** April 21, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Add proper input validation with Bean Validation annotations and make your exception handling production-quality. Every real Spring Boot app has this.

---

## 🌅 Morning Block — Bean Validation (1.5 hrs)

### Why Validate in Spring Boot?

```javascript
// In React, you validate on frontend
const validateForm = (data) => {
    if (!data.email.includes('@')) return 'Invalid email';
    if (data.password.length < 6) return 'Password too short';
};
```

In Spring Boot, you validate on the backend (even if frontend validates too). Never trust client input!

---

### Add Dependency

```xml
<!-- pom.xml — usually included in spring-boot-starter-web -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-validation</artifactId>
</dependency>
```

---

### Validation Annotations

```java
import jakarta.validation.constraints.*;

public class CreateUserRequest {

    @NotNull(message = "Name cannot be null")
    @NotBlank(message = "Name cannot be empty")
    @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
    private String name;

    @NotBlank(message = "Email is required")
    @Email(message = "Must be a valid email address")
    @Size(max = 150, message = "Email cannot exceed 150 characters")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 8, message = "Password must be at least 8 characters")
    @Pattern(regexp = ".*[0-9].*", message = "Password must contain at least one digit")
    private String password;

    @Size(max = 20)
    private String role = "USER";

    @Size(max = 100)
    private String department;

    // Getters and setters...
}
```

**All validation annotations:**
```java
@NotNull         // not null (but can be empty string)
@NotEmpty        // not null AND not empty ("")
@NotBlank        // not null AND not blank ("  ")
@Size(min, max)  // string/collection length
@Min(value)      // number minimum
@Max(value)      // number maximum
@Positive        // > 0
@PositiveOrZero  // >= 0
@Negative        // < 0
@Email           // valid email format
@Pattern(regexp) // matches regex
@Future          // date in future
@Past            // date in past
@Digits(integer, fraction) // for numbers
```

---

### Activate Validation in Controller

```java
@PostMapping
public ResponseEntity<UserResponse> create(
        @Valid @RequestBody CreateUserRequest request) { // @Valid triggers validation!
    return ResponseEntity.status(HttpStatus.CREATED).body(userService.createUser(request));
}
```

---

## 💻 Main Block — Complete Validation + Error Handling (3.5 hrs)

### Step 1: Validated DTOs

```java
// CreatePostRequest.java
public class CreatePostRequest {

    @NotBlank(message = "Title is required")
    @Size(min = 5, max = 200, message = "Title must be 5-200 characters")
    private String title;

    @NotBlank(message = "Content is required")
    @Size(min = 20, message = "Content must be at least 20 characters")
    private String content;

    @Size(max = 10, message = "Maximum 10 tags allowed")
    private List<String> tagNames;

    // Getters and setters...
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public List<String> getTagNames() { return tagNames; }
    public void setTagNames(List<String> tagNames) { this.tagNames = tagNames; }
}

// ChangePasswordRequest.java
public class ChangePasswordRequest {

    @NotBlank(message = "Current password required")
    private String currentPassword;

    @NotBlank(message = "New password required")
    @Size(min = 8, message = "Password must be at least 8 characters")
    @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d)[A-Za-z\\d@$!%*#?&]{8,}$",
             message = "Password must contain letters and numbers")
    private String newPassword;

    @NotBlank(message = "Confirm password required")
    private String confirmPassword;

    // Getters and setters...
}
```

---

### Step 2: Handle MethodArgumentNotValidException (from @Valid)

```java
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // ===== @Valid validation errors =====
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ValidationErrorResponse> handleValidationErrors(
            MethodArgumentNotValidException ex) {

        Map<String, String> fieldErrors = new LinkedHashMap<>();

        ex.getBindingResult().getFieldErrors().forEach(error -> {
            fieldErrors.put(error.getField(), error.getDefaultMessage());
        });

        log.warn("Validation failed: {}", fieldErrors);

        ValidationErrorResponse response = new ValidationErrorResponse(
            HttpStatus.BAD_REQUEST.value(),
            "Validation failed",
            fieldErrors
        );

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
    }

    // ===== @PathVariable / @RequestParam type mismatch =====
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(
            MethodArgumentTypeMismatchException ex) {
        String message = String.format("Parameter '%s' should be of type '%s'",
            ex.getName(), ex.getRequiredType().getSimpleName());
        return ResponseEntity.badRequest()
            .body(new ErrorResponse(400, "TYPE_MISMATCH", message));
    }

    // ===== Invalid JSON body =====
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleInvalidJson(HttpMessageNotReadableException ex) {
        return ResponseEntity.badRequest()
            .body(new ErrorResponse(400, "INVALID_JSON", "Invalid or malformed JSON request"));
    }

    // ===== Resource not found =====
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(ResourceNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(new ErrorResponse(404, "NOT_FOUND", ex.getMessage()));
    }

    // ===== Business rule violations =====
    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ErrorResponse> handleBusiness(BusinessException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
            .body(new ErrorResponse(409, ex.getCode(), ex.getMessage()));
    }

    // ===== Catch-all =====
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGeneral(Exception ex) {
        log.error("Unexpected error: {}", ex.getMessage(), ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(new ErrorResponse(500, "SERVER_ERROR", "An unexpected error occurred"));
    }
}
```

---

### Step 3: Error Response Classes

```java
// ErrorResponse.java
public class ErrorResponse {
    private int status;
    private String code;
    private String message;
    private String timestamp;

    public ErrorResponse(int status, String code, String message) {
        this.status = status;
        this.code = code;
        this.message = message;
        this.timestamp = LocalDateTime.now().toString();
    }

    public int getStatus() { return status; }
    public String getCode() { return code; }
    public String getMessage() { return message; }
    public String getTimestamp() { return timestamp; }
}

// ValidationErrorResponse.java
public class ValidationErrorResponse {
    private int status;
    private String message;
    private Map<String, String> errors;
    private String timestamp;

    public ValidationErrorResponse(int status, String message, Map<String, String> errors) {
        this.status = status;
        this.message = message;
        this.errors = errors;
        this.timestamp = LocalDateTime.now().toString();
    }

    public int getStatus() { return status; }
    public String getMessage() { return message; }
    public Map<String, String> getErrors() { return errors; }
    public String getTimestamp() { return timestamp; }
}
```

---

### Step 4: Custom Exceptions Hierarchy

```java
// Base app exception
public class AppException extends RuntimeException {
    private final String code;
    public AppException(String code, String message) {
        super(message);
        this.code = code;
    }
    public String getCode() { return code; }
}

// Resource not found
public class ResourceNotFoundException extends AppException {
    public ResourceNotFoundException(String resource, Object id) {
        super("NOT_FOUND", resource + " not found with id: " + id);
    }
    public ResourceNotFoundException(String message) {
        super("NOT_FOUND", message);
    }
}

// Business rule violation
public class BusinessException extends AppException {
    public BusinessException(String code, String message) {
        super(code, message);
    }
}

// Specific exceptions
public class UserNotFoundException extends ResourceNotFoundException {
    public UserNotFoundException(Long id) { super("User", id); }
}
public class PostNotFoundException extends ResourceNotFoundException {
    public PostNotFoundException(Long id) { super("Post", id); }
}
public class DuplicateEmailException extends BusinessException {
    public DuplicateEmailException(String email) {
        super("DUPLICATE_EMAIL", "Email already registered: " + email);
    }
}
```

---

### Step 5: Custom Validation Annotation (Advanced)

```java
// Custom @ValidPassword annotation
@Documented
@Constraint(validatedBy = PasswordValidator.class)
@Target({ElementType.FIELD})
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidPassword {
    String message() default "Password must be 8+ chars with letters and numbers";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}

// Validator implementation
public class PasswordValidator implements ConstraintValidator<ValidPassword, String> {

    private static final Pattern PASSWORD_PATTERN =
        Pattern.compile("^(?=.*[A-Za-z])(?=.*\\d).{8,}$");

    @Override
    public boolean isValid(String password, ConstraintValidatorContext context) {
        if (password == null) return false;
        return PASSWORD_PATTERN.matcher(password).matches();
    }
}

// Use it
public class CreateUserRequest {
    @ValidPassword
    private String password;
}
```

---

### Step 6: Test Validation Scenarios

```json
// 1. Missing required fields → 400
POST /api/users
{}

// 2. Invalid email → 400
POST /api/users
{ "name": "Alice", "email": "notanemail", "password": "password123" }

// 3. Password too short → 400
POST /api/users
{ "name": "Alice", "email": "alice@example.com", "password": "123" }

// 4. Duplicate email → 409
POST same email twice

// 5. Non-existent resource → 404
GET /api/users/999

// 6. Wrong type → 400
GET /api/users/abc  (expects Long)
```

Expected validation error response:
```json
{
    "status": 400,
    "message": "Validation failed",
    "errors": {
        "email": "Must be a valid email address",
        "password": "Password must be at least 8 characters"
    },
    "timestamp": "2026-04-21T10:30:00"
}
```

---

## ✅ Day 19 Checklist

- [ ] Added spring-boot-starter-validation dependency
- [ ] Used @NotBlank, @Email, @Size, @Pattern on DTOs
- [ ] Added @Valid to controller method parameters
- [ ] Handle MethodArgumentNotValidException
- [ ] Handle HttpMessageNotReadableException
- [ ] Handle type mismatch exceptions
- [ ] Created clean exception hierarchy
- [ ] Created proper error response format
- [ ] Created custom @ValidPassword annotation
- [ ] Tested all error scenarios in Postman
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 20
**Topic:** Pagination, Sorting, Filtering — real-world data querying
