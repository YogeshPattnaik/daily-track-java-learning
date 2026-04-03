# ☕ Day 10 — DTOs, Request/Response Objects & JSON Mapping

> **Week:** 2 of 4 | **Phase:** Spring Boot Core
> **Date:** April 12, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Learn to separate API contracts from internal models using DTOs. This is professional-grade API design — every real-world Spring Boot app uses this pattern.

---

## 🌅 Morning Block — Why DTOs? (1.5 hrs)

### The Problem with Exposing Models Directly

```java
// ❌ BAD: Directly returning the User entity
@GetMapping("/users/{id}")
public User getUser(@PathVariable int id) {
    return userService.findById(id);
    // Problem: This exposes password, internal IDs, etc.!
}
```

What if your `User` entity has:
- `password` (never expose!)
- `createdAt`, `updatedAt` (might not need in response)
- Database-specific fields

**DTO (Data Transfer Object)** = a separate class that defines exactly what goes in/out of your API.

```
Client sends    →  [Request DTO]  →  Service  →  [Response DTO]  →  Client gets
CreateUserRequest                   User entity   UserResponse
```

---

### React Analogy:
```javascript
// In React, you probably do this:
const createUser = (formData) => {
    // formData has name, email, password, confirmPassword
    // But you only send name, email, password to API
    const { confirmPassword, ...apiData } = formData;
    return axios.post('/api/users', apiData);
};

// The API returns a user object without password
// { id, name, email, role, createdAt }
// NOT { id, name, email, password, role, ... }
```

Same concept in Java — DTOs shape the data flowing in and out.

---

## 💻 Main Block — Implement DTOs Pattern (3.5 hrs)

### Step 1: Create DTO Classes

```java
// Request DTOs (what client sends TO us)
package com.learning.springbasics.dto.request;

public class CreateUserRequest {
    private String name;
    private String email;
    private String password;
    private String role;

    // Default constructor
    public CreateUserRequest() {}

    // Getters and Setters
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
}

public class UpdateUserRequest {
    private String name;
    private String email;
    private String role;

    // Getters and Setters...
}

// Response DTOs (what we send BACK to client)
package com.learning.springbasics.dto.response;

public class UserResponse {
    private int id;
    private String name;
    private String email;
    private String role;
    private boolean active;
    // NOTE: No password field!

    // Constructor from User entity
    public UserResponse(int id, String name, String email, String role, boolean active) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role;
        this.active = active;
    }

    // Getters
    public int getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getRole() { return role; }
    public boolean isActive() { return active; }
}

public class ApiResponse<T> {
    private boolean success;
    private String message;
    private T data;

    public ApiResponse(boolean success, String message, T data) {
        this.success = success;
        this.message = message;
        this.data = data;
    }

    // Getters
    public boolean isSuccess() { return success; }
    public String getMessage() { return message; }
    public T getData() { return data; }
}
```

---

### Step 2: User Entity with Password

```java
package com.learning.springbasics.model;

public class User {
    private int id;
    private String name;
    private String email;
    private String password; // stored hashed — never expose!
    private String role;
    private boolean active;

    public User() {}

    public User(int id, String name, String email, String password, String role) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.password = password;
        this.role = role;
        this.active = true;
    }

    // All getters and setters...
    public int getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getPassword() { return password; }
    public String getRole() { return role; }
    public boolean isActive() { return active; }
    public void setId(int id) { this.id = id; }
    public void setName(String name) { this.name = name; }
    public void setEmail(String email) { this.email = email; }
    public void setPassword(String password) { this.password = password; }
    public void setRole(String role) { this.role = role; }
    public void setActive(boolean active) { this.active = active; }
}
```

---

### Step 3: Mapper — Convert Between Entity and DTO

```java
package com.learning.springbasics.mapper;

import com.learning.springbasics.dto.request.CreateUserRequest;
import com.learning.springbasics.dto.response.UserResponse;
import com.learning.springbasics.model.User;

public class UserMapper {

    // Entity → Response DTO
    public static UserResponse toResponse(User user) {
        return new UserResponse(
            user.getId(),
            user.getName(),
            user.getEmail(),
            user.getRole(),
            user.isActive()
        );
    }

    // Request DTO → Entity
    public static User toEntity(CreateUserRequest request) {
        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPassword(request.getPassword()); // will hash this later
        user.setRole(request.getRole() != null ? request.getRole() : "USER");
        return user;
    }

    // Convert list of entities to list of DTOs
    public static java.util.List<UserResponse> toResponseList(java.util.List<User> users) {
        return users.stream()
            .map(UserMapper::toResponse)
            .collect(java.util.stream.Collectors.toList());
    }
}
```

---

### Step 4: Updated Controller Using DTOs

```java
package com.learning.springbasics.controller;

import com.learning.springbasics.dto.request.CreateUserRequest;
import com.learning.springbasics.dto.request.UpdateUserRequest;
import com.learning.springbasics.dto.response.ApiResponse;
import com.learning.springbasics.dto.response.UserResponse;
import com.learning.springbasics.mapper.UserMapper;
import com.learning.springbasics.model.User;
import com.learning.springbasics.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "http://localhost:3000")
public class UserController {

    @Autowired
    private UserService userService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllUsers() {
        List<User> users = userService.getAllUsers();
        List<UserResponse> responses = UserMapper.toResponseList(users);
        return ResponseEntity.ok(
            new ApiResponse<>(true, "Users retrieved successfully", responses)
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> getUserById(@PathVariable int id) {
        Optional<User> user = userService.getUserById(id);

        if (user.isPresent()) {
            UserResponse response = UserMapper.toResponse(user.get());
            return ResponseEntity.ok(new ApiResponse<>(true, "User found", response));
        } else {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ApiResponse<>(false, "User not found with id: " + id, null));
        }
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserResponse>> createUser(
            @RequestBody CreateUserRequest request) {

        if (request.getName() == null || request.getName().isBlank()) {
            return ResponseEntity.badRequest()
                .body(new ApiResponse<>(false, "Name is required", null));
        }
        if (userService.emailExists(request.getEmail())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ApiResponse<>(false, "Email already registered", null));
        }

        User newUser = UserMapper.toEntity(request);
        User saved = userService.createUser(newUser);
        UserResponse response = UserMapper.toResponse(saved);

        return ResponseEntity.status(HttpStatus.CREATED)
            .body(new ApiResponse<>(true, "User created successfully", response));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> updateUser(
            @PathVariable int id, @RequestBody UpdateUserRequest request) {

        Optional<User> updated = userService.updateUser(id, request.getName(),
            request.getEmail(), request.getRole());

        if (updated.isPresent()) {
            return ResponseEntity.ok(
                new ApiResponse<>(true, "User updated", UserMapper.toResponse(updated.get()))
            );
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(new ApiResponse<>(false, "User not found", null));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteUser(@PathVariable int id) {
        boolean deleted = userService.deleteUser(id);
        if (deleted) {
            return ResponseEntity.ok(new ApiResponse<>(true, "User deleted", null));
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(new ApiResponse<>(false, "User not found", null));
    }
}
```

---

### Step 5: JSON Customization with Jackson Annotations

Spring Boot uses **Jackson** library to convert Java ↔ JSON. You can customize this:

```java
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonAlias;

public class UserResponse {
    @JsonProperty("userId")  // JSON key will be "userId" instead of "id"
    private int id;

    private String name;

    @JsonProperty("emailAddress")  // rename in JSON
    private String email;

    @JsonIgnore  // NEVER include in JSON output
    private String internalCode;

    private String role;
}

// Result JSON:
// { "userId": 1, "name": "Alice", "emailAddress": "alice@example.com", "role": "ADMIN" }
```

**Handling null values:**
```java
import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL) // Don't include null fields in JSON
public class UserResponse {
    private Integer id;
    private String name;
    private String role; // If null, won't appear in JSON
}
```

**Date formatting:**
```java
import com.fasterxml.jackson.annotation.JsonFormat;
import java.time.LocalDateTime;

public class UserResponse {
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime createdAt;
}
```

---

### Step 6: Global Configuration for Jackson

```java
// In application.properties
spring.jackson.serialization.indent_output=true           // pretty print
spring.jackson.default-property-inclusion=non_null        // skip nulls globally
spring.jackson.date-format=yyyy-MM-dd HH:mm:ss
spring.jackson.time-zone=Asia/Kolkata
```

---

### Final API Response Pattern (Standard)

```json
// Success response
{
    "success": true,
    "message": "User created successfully",
    "data": {
        "id": 5,
        "name": "Eve Davis",
        "email": "eve@example.com",
        "role": "USER",
        "active": true
    }
}

// Error response
{
    "success": false,
    "message": "User not found with id: 999",
    "data": null
}
```

---

## ✅ Day 10 Checklist

- [ ] Understand why DTOs are important
- [ ] Created CreateUserRequest DTO
- [ ] Created UpdateUserRequest DTO
- [ ] Created UserResponse DTO (without password)
- [ ] Created generic ApiResponse wrapper
- [ ] Created UserMapper utility class
- [ ] Updated Controller to use DTOs
- [ ] Used Jackson annotations (@JsonIgnore, @JsonProperty)
- [ ] Tested with Postman — password not in response
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 11
**Topic:** Dependency Injection — @Service, @Component, @Autowired, constructor injection
