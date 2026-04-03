# ☕ Day 11 — Dependency Injection: @Service, @Component, @Autowired

> **Week:** 2 of 4 | **Phase:** Spring Boot Core
> **Date:** April 13, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Deeply understand Spring's Dependency Injection (DI) container — the heart of Spring Framework. By end of day, you'll structure multi-layer apps professionally using constructor injection.

---

## 🌅 Morning Block — DI Theory (1.5 hrs)

### What is Dependency Injection?

**Without DI (manual creation):**
```java
// You manually create everything
public class UserController {
    private UserService userService;
    private EmailService emailService;

    public UserController() {
        this.emailService = new EmailService(); // tight coupling!
        this.userService = new UserService(this.emailService); // order matters!
    }
}
```

Problems:
- Tight coupling — changing EmailService breaks UserController
- Hard to test (can't mock dependencies)
- You manage object lifecycle manually

**With DI (Spring manages it):**
```java
@RestController
public class UserController {
    private final UserService userService; // just declare — Spring provides it!

    @Autowired
    public UserController(UserService userService) {
        this.userService = userService; // Spring injects this
    }
}
```

Spring's IoC (Inversion of Control) Container:
- Scans your code for annotations
- Creates objects (beans) and stores them
- Injects them where needed
- Manages their lifecycle

---

### React Context Analogy:
```javascript
// React context = Spring IoC container
const ServiceContext = createContext();

// Provider "registers" services (like Spring beans)
<ServiceContext.Provider value={{ userService, emailService }}>
    <App />
</ServiceContext.Provider>

// Consumer "injects" what it needs
const UserPage = () => {
    const { userService } = useContext(ServiceContext); // injected!
};
```

```java
// Spring equivalent
@Service
public class UserService { ... } // Registered in container

@RestController
public class UserController {
    @Autowired
    private UserService userService; // Injected from container
}
```

---

### Spring Stereotypes (Annotations)

| Annotation | Layer | Purpose |
|------------|-------|---------|
| `@Component` | Any | Generic Spring bean |
| `@Service` | Business Logic | Service layer beans |
| `@Repository` | Data Access | DAO/Repository beans |
| `@Controller` | Web Layer | Handles HTTP (MVC) |
| `@RestController` | Web Layer | `@Controller` + `@ResponseBody` |
| `@Configuration` | Config | Java-based config class |

They all register a class as a Spring bean — semantic difference helps with code organization.

---

### Three Ways to Inject

```java
// ❌ 1. Field Injection (simple but not recommended)
@RestController
public class UserController {
    @Autowired
    private UserService userService; // spring injects into private field via reflection
}

// ✅ 2. Constructor Injection (RECOMMENDED — best practice)
@RestController
public class UserController {
    private final UserService userService; // final = can't change after construction

    @Autowired // optional in Spring 4.3+ if single constructor
    public UserController(UserService userService) {
        this.userService = userService;
    }
}

// 3. Setter Injection (optional dependencies)
@RestController
public class UserController {
    private UserService userService;

    @Autowired
    public void setUserService(UserService userService) {
        this.userService = userService;
    }
}
```

> **Why constructor injection?**
> - Dependencies are explicit
> - `final` = immutable after creation
> - Easy to test (just pass mock in constructor)
> - Works without Spring in unit tests

---

## 💻 Main Block — Multi-Layer Application (3.5 hrs)

### Project Structure (Professional):
```
com.learning.springbasics/
├── controller/
│   └── UserController.java      ← @RestController
├── service/
│   ├── UserService.java         ← interface
│   └── UserServiceImpl.java     ← @Service
├── repository/
│   └── UserRepository.java      ← @Repository (in-memory)
├── model/
│   └── User.java
├── dto/
│   ├── request/...
│   └── response/...
└── util/
    └── PasswordEncoder.java     ← @Component
```

---

### Step 1: Repository Layer

```java
package com.learning.springbasics.repository;

import com.learning.springbasics.model.User;
import java.util.List;
import java.util.Optional;

// Interface defines the contract
public interface UserRepository {
    User save(User user);
    Optional<User> findById(int id);
    Optional<User> findByEmail(String email);
    List<User> findAll();
    List<User> findByRole(String role);
    boolean delete(int id);
    boolean existsByEmail(String email);
}
```

```java
package com.learning.springbasics.repository;

import com.learning.springbasics.model.User;
import org.springframework.stereotype.Repository;

import java.util.*;
import java.util.stream.Collectors;

@Repository
public class InMemoryUserRepository implements UserRepository {
    private final Map<Integer, User> store = new HashMap<>();
    private int nextId = 1;

    @Override
    public User save(User user) {
        if (user.getId() == 0) {
            user.setId(nextId++);
        }
        store.put(user.getId(), user);
        return user;
    }

    @Override
    public Optional<User> findById(int id) {
        return Optional.ofNullable(store.get(id));
    }

    @Override
    public Optional<User> findByEmail(String email) {
        return store.values().stream()
            .filter(u -> u.getEmail().equalsIgnoreCase(email))
            .findFirst();
    }

    @Override
    public List<User> findAll() {
        return new ArrayList<>(store.values());
    }

    @Override
    public List<User> findByRole(String role) {
        return store.values().stream()
            .filter(u -> u.getRole().equalsIgnoreCase(role))
            .collect(Collectors.toList());
    }

    @Override
    public boolean delete(int id) {
        return store.remove(id) != null;
    }

    @Override
    public boolean existsByEmail(String email) {
        return store.values().stream()
            .anyMatch(u -> u.getEmail().equalsIgnoreCase(email));
    }
}
```

---

### Step 2: Service Interface + Implementation

```java
// Service Interface
package com.learning.springbasics.service;

import com.learning.springbasics.dto.request.CreateUserRequest;
import com.learning.springbasics.dto.response.UserResponse;
import java.util.List;
import java.util.Optional;

public interface UserService {
    UserResponse createUser(CreateUserRequest request);
    Optional<UserResponse> getUserById(int id);
    List<UserResponse> getAllUsers();
    Optional<UserResponse> updateUser(int id, CreateUserRequest request);
    boolean deleteUser(int id);
}
```

```java
// Service Implementation
package com.learning.springbasics.service;

import com.learning.springbasics.dto.request.CreateUserRequest;
import com.learning.springbasics.dto.response.UserResponse;
import com.learning.springbasics.mapper.UserMapper;
import com.learning.springbasics.model.User;
import com.learning.springbasics.repository.UserRepository;
import com.learning.springbasics.util.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder; // utility dependency

    // Constructor Injection — Spring provides both!
    public UserServiceImpl(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public UserResponse createUser(CreateUserRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already registered: " + request.getEmail());
        }

        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword())); // encode password
        user.setRole(request.getRole() != null ? request.getRole() : "USER");

        User saved = userRepository.save(user);
        return UserMapper.toResponse(saved);
    }

    @Override
    public Optional<UserResponse> getUserById(int id) {
        return userRepository.findById(id).map(UserMapper::toResponse);
    }

    @Override
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll()
            .stream()
            .map(UserMapper::toResponse)
            .collect(Collectors.toList());
    }

    @Override
    public Optional<UserResponse> updateUser(int id, CreateUserRequest request) {
        return userRepository.findById(id).map(user -> {
            user.setName(request.getName());
            user.setEmail(request.getEmail());
            if (request.getRole() != null) user.setRole(request.getRole());
            userRepository.save(user);
            return UserMapper.toResponse(user);
        });
    }

    @Override
    public boolean deleteUser(int id) {
        return userRepository.delete(id);
    }
}
```

---

### Step 3: Utility Component

```java
package com.learning.springbasics.util;

import org.springframework.stereotype.Component;

@Component // Generic Spring bean
public class PasswordEncoder {

    // Simple mock encoding (in real app, use BCrypt)
    public String encode(String rawPassword) {
        return "encoded_" + rawPassword.hashCode();
    }

    public boolean matches(String rawPassword, String encodedPassword) {
        return encode(rawPassword).equals(encodedPassword);
    }
}
```

---

### Step 4: Updated Controller with Constructor Injection

```java
package com.learning.springbasics.controller;

import com.learning.springbasics.dto.request.CreateUserRequest;
import com.learning.springbasics.dto.response.ApiResponse;
import com.learning.springbasics.dto.response.UserResponse;
import com.learning.springbasics.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService; // final! — constructor injection

    // Spring auto-injects UserService (single constructor)
    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAll() {
        List<UserResponse> users = userService.getAllUsers();
        return ResponseEntity.ok(new ApiResponse<>(true, "Success", users));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> getById(@PathVariable int id) {
        Optional<UserResponse> user = userService.getUserById(id);
        return user
            .map(u -> ResponseEntity.ok(new ApiResponse<>(true, "Found", u)))
            .orElse(ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ApiResponse<>(false, "Not found", null)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserResponse>> create(@RequestBody CreateUserRequest req) {
        try {
            UserResponse created = userService.createUser(req);
            return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(true, "Created", created));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ApiResponse<>(false, e.getMessage(), null));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> update(
            @PathVariable int id, @RequestBody CreateUserRequest req) {
        return userService.updateUser(id, req)
            .map(u -> ResponseEntity.ok(new ApiResponse<>(true, "Updated", u)))
            .orElse(ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ApiResponse<>(false, "Not found", null)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable int id) {
        boolean deleted = userService.deleteUser(id);
        if (deleted) {
            return ResponseEntity.ok(new ApiResponse<>(true, "Deleted", null));
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(new ApiResponse<>(false, "Not found", null));
    }
}
```

---

### Step 5: Bean Scopes (Brief)

```java
// Default: Singleton — one instance per app
@Service
public class UserService { ... }

// Prototype — new instance every time it's injected
@Service
@Scope("prototype")
public class TransactionProcessor { ... }

// Request — one per HTTP request (web apps)
@Service
@Scope("request")
public class RequestContext { ... }
```

---

## 🌙 Evening Block — Revision

### DI Benefits Summary:
1. **Loose coupling** — components don't know about each other's implementations
2. **Testable** — mock dependencies in unit tests
3. **Reusable** — swap implementations without changing callers
4. **Managed lifecycle** — Spring handles creation and cleanup

### The Three-Layer Rule:
```
Controller  — only knows Service (never Repository or DB)
Service     — knows Repository (business logic here)
Repository  — knows data storage (no business logic)
```

---

## ✅ Day 11 Checklist

- [ ] Understand IoC and DI concepts
- [ ] Know difference between @Service, @Repository, @Component
- [ ] Created Repository interface + in-memory implementation
- [ ] Created Service interface + implementation
- [ ] Used constructor injection everywhere (no field injection)
- [ ] Created @Component utility (PasswordEncoder)
- [ ] Updated Controller to use constructor injection
- [ ] Understand three-layer architecture
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 12
**Topic:** Configuration with `application.properties`, Logging, Profiles
