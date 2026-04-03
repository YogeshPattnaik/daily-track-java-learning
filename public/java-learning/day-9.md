# ☕ Day 9 — REST APIs: Controllers, Annotations & Endpoints

> **Week:** 2 of 4 | **Phase:** Spring Boot Core
> **Date:** April 11, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Build a complete set of REST endpoints following best practices. By end of day, you'll have a fully functional API with GET, POST, PUT, PATCH, DELETE endpoints using proper HTTP conventions.

---

## 🌅 Morning Block — REST API Design (1.5 hrs)

### REST Principles (You Know This From React!)

You've been calling REST APIs from React for 5 years. Now you're building them.

| HTTP Method | Action | Example |
|-------------|--------|---------|
| GET | Read data | `GET /api/users` |
| POST | Create new | `POST /api/users` |
| PUT | Replace entirely | `PUT /api/users/1` |
| PATCH | Update partially | `PATCH /api/users/1` |
| DELETE | Remove | `DELETE /api/users/1` |

### URL Naming Conventions:
```
✅ /api/users           — list all users
✅ /api/users/1         — specific user
✅ /api/users/1/orders  — user's orders (nested resource)
✅ /api/products?category=electronics  — filter with query params

❌ /api/getUsers        — verbs in URL
❌ /api/createUser      — verbs in URL
❌ /api/user/delete/1   — wrong HTTP method usage
```

### HTTP Status Codes You Must Know:
```
2xx Success:
  200 OK             — general success
  201 Created        — resource created
  204 No Content     — success but no body (DELETE)

4xx Client Error:
  400 Bad Request    — invalid data sent
  401 Unauthorized   — not logged in
  403 Forbidden      — logged in but no permission
  404 Not Found      — resource doesn't exist
  409 Conflict       — duplicate (email already exists)

5xx Server Error:
  500 Internal Error — something crashed on server
```

---

## 💻 Main Block — Build a Complete REST API (3.5 hrs)

### Step 1: Create User Model (POJO)

```java
package com.learning.springbasics.model;

public class User {
    private int id;
    private String name;
    private String email;
    private String role;
    private boolean active;

    // Default constructor (required for JSON deserialization)
    public User() {}

    public User(int id, String name, String email, String role) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role;
        this.active = true;
    }

    // Getters
    public int getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getRole() { return role; }
    public boolean isActive() { return active; }

    // Setters
    public void setId(int id) { this.id = id; }
    public void setName(String name) { this.name = name; }
    public void setEmail(String email) { this.email = email; }
    public void setRole(String role) { this.role = role; }
    public void setActive(boolean active) { this.active = active; }

    @Override
    public String toString() {
        return "User{id=" + id + ", name='" + name + "', email='" + email + "', role='" + role + "'}";
    }
}
```

---

### Step 2: In-Memory "Database" (Service with ArrayList)

```java
package com.learning.springbasics.service;

import com.learning.springbasics.model.User;
import org.springframework.stereotype.Service;
import java.util.*;
import java.util.stream.Collectors;

@Service // Spring will create and manage this bean
public class UserService {
    private final List<User> users = new ArrayList<>();
    private int nextId = 1;

    // Initialize with sample data
    public UserService() {
        users.add(new User(nextId++, "Alice Johnson", "alice@example.com", "ADMIN"));
        users.add(new User(nextId++, "Bob Smith", "bob@example.com", "USER"));
        users.add(new User(nextId++, "Carol White", "carol@example.com", "USER"));
        users.add(new User(nextId++, "Dave Brown", "dave@example.com", "MANAGER"));
    }

    public List<User> getAllUsers() {
        return new ArrayList<>(users);
    }

    public Optional<User> getUserById(int id) {
        return users.stream().filter(u -> u.getId() == id).findFirst();
    }

    public Optional<User> getUserByEmail(String email) {
        return users.stream()
            .filter(u -> u.getEmail().equalsIgnoreCase(email))
            .findFirst();
    }

    public List<User> getUsersByRole(String role) {
        return users.stream()
            .filter(u -> u.getRole().equalsIgnoreCase(role))
            .collect(Collectors.toList());
    }

    public User createUser(User user) {
        user.setId(nextId++);
        user.setActive(true);
        users.add(user);
        return user;
    }

    public Optional<User> updateUser(int id, User updated) {
        return users.stream()
            .filter(u -> u.getId() == id)
            .findFirst()
            .map(u -> {
                u.setName(updated.getName());
                u.setEmail(updated.getEmail());
                u.setRole(updated.getRole());
                return u;
            });
    }

    public Optional<User> patchUser(int id, Map<String, Object> updates) {
        return users.stream()
            .filter(u -> u.getId() == id)
            .findFirst()
            .map(u -> {
                if (updates.containsKey("name")) u.setName((String) updates.get("name"));
                if (updates.containsKey("email")) u.setEmail((String) updates.get("email"));
                if (updates.containsKey("role")) u.setRole((String) updates.get("role"));
                if (updates.containsKey("active")) u.setActive((Boolean) updates.get("active"));
                return u;
            });
    }

    public boolean deleteUser(int id) {
        return users.removeIf(u -> u.getId() == id);
    }

    public boolean emailExists(String email) {
        return users.stream().anyMatch(u -> u.getEmail().equalsIgnoreCase(email));
    }
}
```

---

### Step 3: Complete REST Controller

```java
package com.learning.springbasics.controller;

import com.learning.springbasics.model.User;
import com.learning.springbasics.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired
    private UserService userService;

    // ============ GET ALL ============
    // GET /api/users
    // GET /api/users?role=ADMIN
    @GetMapping
    public ResponseEntity<List<User>> getAllUsers(
            @RequestParam(required = false) String role) {

        List<User> users;
        if (role != null) {
            users = userService.getUsersByRole(role);
        } else {
            users = userService.getAllUsers();
        }
        return ResponseEntity.ok(users);
    }

    // ============ GET ONE ============
    // GET /api/users/1
    @GetMapping("/{id}")
    public ResponseEntity<?> getUserById(@PathVariable int id) {
        Optional<User> user = userService.getUserById(id);

        if (user.isPresent()) {
            return ResponseEntity.ok(user.get());
        } else {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "User not found with id: " + id));
        }
    }

    // ============ CREATE ============
    // POST /api/users
    // Body: { "name": "Eve", "email": "eve@example.com", "role": "USER" }
    @PostMapping
    public ResponseEntity<?> createUser(@RequestBody User user) {
        // Validation
        if (user.getName() == null || user.getName().isBlank()) {
            return ResponseEntity.badRequest()
                .body(Map.of("error", "Name is required"));
        }
        if (user.getEmail() == null || user.getEmail().isBlank()) {
            return ResponseEntity.badRequest()
                .body(Map.of("error", "Email is required"));
        }
        if (userService.emailExists(user.getEmail())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "Email already exists: " + user.getEmail()));
        }

        User created = userService.createUser(user);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // ============ UPDATE (Full Replace) ============
    // PUT /api/users/1
    @PutMapping("/{id}")
    public ResponseEntity<?> updateUser(@PathVariable int id, @RequestBody User user) {
        Optional<User> updated = userService.updateUser(id, user);

        if (updated.isPresent()) {
            return ResponseEntity.ok(updated.get());
        } else {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "User not found with id: " + id));
        }
    }

    // ============ PATCH (Partial Update) ============
    // PATCH /api/users/1
    // Body: { "role": "ADMIN" }  — only update role
    @PatchMapping("/{id}")
    public ResponseEntity<?> patchUser(@PathVariable int id,
                                       @RequestBody Map<String, Object> updates) {
        Optional<User> patched = userService.patchUser(id, updates);

        if (patched.isPresent()) {
            return ResponseEntity.ok(patched.get());
        } else {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "User not found"));
        }
    }

    // ============ DELETE ============
    // DELETE /api/users/1
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable int id) {
        boolean deleted = userService.deleteUser(id);

        if (deleted) {
            return ResponseEntity.noContent().build(); // 204 No Content
        } else {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "User not found with id: " + id));
        }
    }

    // ============ EXTRA: Count endpoint ============
    // GET /api/users/count
    @GetMapping("/count")
    public ResponseEntity<Map<String, Integer>> count() {
        return ResponseEntity.ok(Map.of("total", userService.getAllUsers().size()));
    }
}
```

---

### Step 4: Test All Endpoints in Postman

Create a Postman collection: `Spring Boot Users API`

**1. GET All Users**
```
GET http://localhost:8080/api/users
```

**2. GET Users by Role**
```
GET http://localhost:8080/api/users?role=ADMIN
```

**3. GET User by ID**
```
GET http://localhost:8080/api/users/1
GET http://localhost:8080/api/users/999  ← Should return 404
```

**4. POST Create User**
```
POST http://localhost:8080/api/users
Content-Type: application/json
Body:
{
    "name": "Eve Davis",
    "email": "eve@example.com",
    "role": "USER"
}
```

**5. POST Duplicate Email**
```
POST again with same email → Should return 409 Conflict
```

**6. PUT Update User**
```
PUT http://localhost:8080/api/users/1
Content-Type: application/json
Body:
{
    "name": "Alice Smith",
    "email": "alice.smith@example.com",
    "role": "ADMIN"
}
```

**7. PATCH Partial Update**
```
PATCH http://localhost:8080/api/users/2
Content-Type: application/json
Body:
{
    "role": "MANAGER"
}
```

**8. DELETE User**
```
DELETE http://localhost:8080/api/users/3
```

---

### Step 5: Add CORS (For Your React Frontend!)

```java
// In your controller or globally
@CrossOrigin(origins = "http://localhost:3000") // Allow React dev server
@RestController
@RequestMapping("/api/users")
public class UserController { ... }

// OR global config
@Configuration
public class WebConfig implements WebMvcConfigurer {
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
            .allowedOrigins("http://localhost:3000")
            .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE");
    }
}
```

---

## 🌙 Evening Block — Revision

### Annotation Quick Reference:

```java
@RestController          // This class handles HTTP requests
@RequestMapping("/base") // All methods start with /base
@GetMapping("/path")     // Handle GET /base/path
@PostMapping("/path")    // Handle POST /base/path
@PutMapping("/{id}")     // Handle PUT /base/{id}
@PatchMapping("/{id}")   // Handle PATCH /base/{id}
@DeleteMapping("/{id}")  // Handle DELETE /base/{id}
@PathVariable int id     // From /users/1 → id = 1
@RequestParam String q   // From ?q=search → q = "search"
@RequestBody User user   // From JSON body
@CrossOrigin(...)        // Allow frontend to call this API
```

---

## ✅ Day 9 Checklist

- [ ] Understand REST HTTP methods and conventions
- [ ] Understand HTTP status codes
- [ ] Created User model (POJO)
- [ ] Created UserService with in-memory storage
- [ ] Created full CRUD controller
- [ ] Implemented GET, POST, PUT, PATCH, DELETE
- [ ] Proper error responses (404, 409, 400)
- [ ] Tested all endpoints in Postman
- [ ] Added CORS configuration
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 10
**Topic:** DTOs, Request/Response Objects, JSON Mapping
Learn to separate your API contract from your internal models.
