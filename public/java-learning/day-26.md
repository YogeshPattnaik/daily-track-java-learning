# ☕ Day 26 — Testing + Postman Collections + API Docs

> **Week:** 4 of 4 | **Phase:** Advanced + Production
> **Date:** April 28, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Write basic unit and integration tests, build a comprehensive Postman collection, and add API documentation with Swagger/OpenAPI. These are must-haves for any professional project.

---

## 🌅 Morning Block — Unit Testing (1.5 hrs)

### Testing Layers

```
Unit Tests      → Test one class in isolation (mock dependencies)
Integration Tests → Test multiple layers together
End-to-End Tests  → Full flow from HTTP to DB
```

### JUnit 5 + Mockito (Default in Spring Boot)

```xml
<!-- Already included in spring-boot-starter-test -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-test</artifactId>
    <scope>test</scope>
</dependency>
```

---

## 💻 Main Block — Write Tests (3.5 hrs)

### 1. Unit Test for UserService

```java
package com.learning.userapi.service;

import com.learning.userapi.dto.request.CreateUserRequest;
import com.learning.userapi.dto.response.UserResponse;
import com.learning.userapi.entity.User;
import com.learning.userapi.exception.BusinessException;
import com.learning.userapi.repository.UserRepository;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.List;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("UserService Tests")
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private UserServiceImpl userService;

    private User testUser;
    private CreateUserRequest createRequest;

    @BeforeEach
    void setUp() {
        testUser = new User("Alice", "alice@example.com", "hashed_pass", "USER", "Engineering");
        testUser.setId(1L);
        testUser.setActive(true);

        createRequest = new CreateUserRequest();
        createRequest.setName("Alice");
        createRequest.setEmail("alice@example.com");
        createRequest.setPassword("password123");
        createRequest.setRole("USER");
    }

    // ===== CREATE TESTS =====

    @Test
    @DisplayName("Should create user successfully")
    void createUser_WhenValidRequest_ShouldSucceed() {
        // Arrange
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("hashed_pass");
        when(userRepository.save(any(User.class))).thenReturn(testUser);

        // Act
        UserResponse result = userService.createUser(createRequest);

        // Assert
        assertThat(result).isNotNull();
        assertThat(result.getName()).isEqualTo("Alice");
        assertThat(result.getEmail()).isEqualTo("alice@example.com");

        verify(userRepository).existsByEmail("alice@example.com");
        verify(passwordEncoder).encode("password123");
        verify(userRepository).save(any(User.class));
    }

    @Test
    @DisplayName("Should throw exception when email already exists")
    void createUser_WhenEmailExists_ShouldThrowException() {
        // Arrange
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(true);

        // Act & Assert
        assertThatThrownBy(() -> userService.createUser(createRequest))
            .isInstanceOf(BusinessException.class)
            .hasMessageContaining("already registered");

        verify(userRepository, never()).save(any());
    }

    // ===== READ TESTS =====

    @Test
    @DisplayName("Should return user when found by ID")
    void getUserById_WhenUserExists_ShouldReturnUser() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));

        UserResponse result = userService.getUserById(1L);

        assertThat(result.getId()).isEqualTo(1L);
        assertThat(result.getName()).isEqualTo("Alice");
    }

    @Test
    @DisplayName("Should throw exception when user not found")
    void getUserById_WhenNotFound_ShouldThrow() {
        when(userRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.getUserById(999L))
            .isInstanceOf(ResourceNotFoundException.class)
            .hasMessageContaining("not found");
    }

    @Test
    @DisplayName("Should return all users")
    void getAllUsers_ShouldReturnList() {
        User user2 = new User("Bob", "bob@example.com", "pass", "USER", "Sales");
        user2.setId(2L);

        when(userRepository.findAll()).thenReturn(List.of(testUser, user2));

        List<UserResponse> result = userService.getAllUsers(false);

        assertThat(result).hasSize(2);
        assertThat(result.get(0).getName()).isEqualTo("Alice");
    }

    // ===== UPDATE TESTS =====

    @Test
    @DisplayName("Should update user name")
    void updateUser_WhenUserExists_ShouldUpdate() {
        UpdateUserRequest updateReq = new UpdateUserRequest();
        updateReq.setName("Alice Updated");

        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UserResponse result = userService.updateUser(1L, updateReq);

        assertThat(result.getName()).isEqualTo("Alice Updated");
    }

    // ===== DELETE TESTS =====

    @Test
    @DisplayName("Should delete user when exists")
    void deleteUser_WhenExists_ShouldDelete() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
        doNothing().when(userRepository).delete(testUser);

        assertThatCode(() -> userService.deleteUser(1L)).doesNotThrowAnyException();

        verify(userRepository).delete(testUser);
    }
}
```

---

### 2. Integration Test for Controller

```java
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:h2:mem:testdb",
    "spring.jpa.hibernate.ddl-auto=create-drop"
})
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String adminToken;

    @BeforeEach
    void setUp() throws Exception {
        userRepository.deleteAll();

        // Create admin user
        User admin = new User("Admin", "admin@test.com",
            passwordEncoder.encode("admin123"), "ADMIN", "IT");
        userRepository.save(admin);

        // Login to get token
        String loginBody = """
            {"email": "admin@test.com", "password": "admin123"}
        """;

        MvcResult result = mockMvc.perform(post("/api/auth/login")
            .contentType(MediaType.APPLICATION_JSON)
            .content(loginBody))
            .andExpect(status().isOk())
            .andReturn();

        String response = result.getResponse().getContentAsString();
        adminToken = objectMapper.readTree(response).get("token").asText();
    }

    @Test
    void createUser_WithValidData_ShouldReturn201() throws Exception {
        String requestBody = """
            {
                "name": "Test User",
                "email": "test@example.com",
                "password": "password123",
                "role": "USER"
            }
        """;

        mockMvc.perform(post("/api/users")
            .header("Authorization", "Bearer " + adminToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(requestBody))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.name").value("Test User"))
            .andExpect(jsonPath("$.email").value("test@example.com"))
            .andExpect(jsonPath("$.password").doesNotExist()); // password not exposed!
    }

    @Test
    void getAllUsers_WithoutAuth_ShouldReturn403() throws Exception {
        mockMvc.perform(get("/api/users"))
            .andExpect(status().isForbidden());
    }

    @Test
    void getAllUsers_WithAdminToken_ShouldReturn200() throws Exception {
        mockMvc.perform(get("/api/users")
            .header("Authorization", "Bearer " + adminToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.content").isArray());
    }

    @Test
    void createUser_WithInvalidEmail_ShouldReturn400() throws Exception {
        String requestBody = """
            {"name": "Test", "email": "notanemail", "password": "password123"}
        """;

        mockMvc.perform(post("/api/users")
            .header("Authorization", "Bearer " + adminToken)
            .contentType(MediaType.APPLICATION_JSON)
            .content(requestBody))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.errors.email").exists());
    }
}
```

---

### 3. Add Swagger/OpenAPI Documentation

```xml
<dependency>
    <groupId>org.springdoc</groupId>
    <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
    <version>2.3.0</version>
</dependency>
```

```properties
# application.properties
springdoc.api-docs.path=/api-docs
springdoc.swagger-ui.path=/swagger-ui.html
springdoc.swagger-ui.enabled=true
```

```java
// Annotate your controller methods
@RestController
@RequestMapping("/api/users")
@Tag(name = "Users", description = "User management APIs")
public class UserController {

    @Operation(
        summary = "Get all users",
        description = "Returns paginated list. Admin only.",
        responses = {
            @ApiResponse(responseCode = "200", description = "Success"),
            @ApiResponse(responseCode = "403", description = "Forbidden")
        }
    )
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PagedResponse<UserResponse>> getAllUsers(...) { ... }

    @Operation(summary = "Create user")
    @PostMapping
    public ResponseEntity<UserResponse> createUser(
            @RequestBody @Schema(description = "User creation data") CreateUserRequest req) { ... }
}
```

Test: Open `http://localhost:8080/swagger-ui.html` in browser

---

### 4. Postman Collection Setup

Create a Postman collection with these folders:
```
Blog API/
├── Auth/
│   ├── Register
│   ├── Login ← set token as collection variable
│   └── Get Me
├── Users/
│   ├── Get All Users
│   ├── Get User by ID
│   ├── Create User
│   ├── Update User
│   └── Delete User
├── Posts/
│   ├── Get Published Posts
│   ├── Create Post
│   ├── Publish Post
│   └── Delete Post
└── Tags/
    └── Get All Tags
```

Add pre-request script to set auth:
```javascript
// Collection-level test script after Login request
if (pm.response.code === 200) {
    const response = pm.response.json();
    pm.collectionVariables.set("token", response.token);
}
```

Set Authorization header for protected requests:
```
Authorization: Bearer {{token}}
```

---

## ✅ Day 26 Checklist

- [ ] Written unit tests for UserService
- [ ] All 5 test categories (create, read, update, delete, error cases)
- [ ] Written integration test for UserController
- [ ] Used MockMvc for HTTP-level testing
- [ ] Added Springdoc OpenAPI dependency
- [ ] Added @Operation annotations to controllers
- [ ] Swagger UI accessible at /swagger-ui.html
- [ ] Built complete Postman collection
- [ ] Postman saves token automatically after login
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 27
**Topic:** Deployment — build JAR, run on server, environment configs
