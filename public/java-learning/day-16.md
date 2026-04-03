# ☕ Day 16 — Spring Data JPA: Entities, Repositories & Query Methods

> **Week:** 3 of 4 | **Phase:** Database + Real Backend
> **Date:** April 18, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Master JPA entities, repository methods, JPQL queries, and custom queries. By end of day, you'll have a fully DB-connected User API.

---

## 🌅 Morning Block — JPA Deep Dive (1.5 hrs)

### JPA Repository Hierarchy

```
Repository<T, ID>
    └── CrudRepository<T, ID>      ← basic CRUD
        └── PagingAndSortingRepository<T, ID>  ← pagination
            └── JpaRepository<T, ID>           ← JPA-specific + flush, etc.
```

You'll almost always use `JpaRepository`.

### Auto-Generated Query Methods

Spring generates SQL from method names automatically:

```java
public interface UserRepository extends JpaRepository<User, Long> {

    // findBy + FieldName
    Optional<User> findByEmail(String email);
    List<User> findByRole(String role);
    List<User> findByActive(boolean active);

    // AND / OR
    List<User> findByRoleAndActive(String role, boolean active);
    List<User> findByRoleOrName(String role, String name);

    // Comparisons
    List<User> findByAgeGreaterThan(int age);
    List<User> findByAgeLessThanEqual(int maxAge);
    List<User> findByAgeBetween(int min, int max);

    // String operations
    List<User> findByNameContaining(String keyword);      // LIKE %keyword%
    List<User> findByNameStartingWith(String prefix);     // LIKE prefix%
    List<User> findByNameEndingWith(String suffix);       // LIKE %suffix
    List<User> findByNameIgnoreCase(String name);         // case insensitive

    // Null checks
    List<User> findByDepartmentIsNull();
    List<User> findByDepartmentIsNotNull();

    // Ordering
    List<User> findByRoleOrderByNameAsc(String role);
    List<User> findAllByOrderByCreatedAtDesc();

    // Counts and exists
    long countByRole(String role);
    boolean existsByEmail(String email);

    // Delete
    void deleteByRole(String role);
    long deleteByActiveIsFalse();
}
```

---

### @Query — Custom JPQL Queries

```java
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long> {

    // JPQL — uses class/field names, NOT table/column names
    @Query("SELECT u FROM User u WHERE u.email = :email AND u.active = true")
    Optional<User> findActiveUserByEmail(@Param("email") String email);

    @Query("SELECT u FROM User u WHERE LOWER(u.name) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    List<User> searchByName(@Param("keyword") String keyword);

    @Query("SELECT COUNT(u) FROM User u WHERE u.role = :role AND u.active = true")
    long countActiveByRole(@Param("role") String role);

    // SELECT specific fields (returns Object[])
    @Query("SELECT u.id, u.name, u.email FROM User u WHERE u.role = :role")
    List<Object[]> findNamesAndEmailsByRole(@Param("role") String role);

    // Native SQL (when JPQL isn't enough)
    @Query(value = "SELECT * FROM users WHERE YEAR(created_at) = :year", nativeQuery = true)
    List<User> findUsersCreatedInYear(@Param("year") int year);

    // Update query
    @Modifying
    @Query("UPDATE User u SET u.active = false WHERE u.id = :id")
    int deactivateUser(@Param("id") Long id);
}
```

---

## 💻 Main Block — Full DB-Connected Application (3.5 hrs)

### Step 1: Complete User Entity

```java
package com.learning.userapi.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users",
    uniqueConstraints = {
        @UniqueConstraint(columnNames = "email", name = "uq_users_email")
    }
)
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false, length = 100)
    private String name;

    @Column(name = "email", nullable = false, unique = true, length = 150)
    private String email;

    @Column(name = "password", nullable = false)
    private String password;

    @Column(name = "role", length = 20)
    private String role = "USER";

    @Column(name = "department", length = 100)
    private String department;

    @Column(name = "active")
    private boolean active = true;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist // Called before INSERT
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate // Called before UPDATE
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public User() {}

    public User(String name, String email, String password, String role, String department) {
        this.name = name;
        this.email = email;
        this.password = password;
        this.role = role;
        this.department = department;
    }

    // All Getters
    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getPassword() { return password; }
    public String getRole() { return role; }
    public String getDepartment() { return department; }
    public boolean isActive() { return active; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    // All Setters
    public void setName(String name) { this.name = name; }
    public void setEmail(String email) { this.email = email; }
    public void setPassword(String password) { this.password = password; }
    public void setRole(String role) { this.role = role; }
    public void setDepartment(String department) { this.department = department; }
    public void setActive(boolean active) { this.active = active; }
}
```

---

### Step 2: Complete UserRepository

```java
package com.learning.userapi.repository;

import com.learning.userapi.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);
    List<User> findByRole(String role);
    List<User> findByActive(boolean active);
    List<User> findByDepartment(String department);
    List<User> findByRoleAndActive(String role, boolean active);
    boolean existsByEmail(String email);
    long countByRole(String role);
    List<User> findByOrderByNameAsc();

    @Query("SELECT u FROM User u WHERE LOWER(u.name) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    List<User> searchUsers(@Param("keyword") String keyword);

    @Query("SELECT u FROM User u WHERE u.role = :role AND u.active = true ORDER BY u.name")
    List<User> findActiveByRole(@Param("role") String role);

    @Modifying
    @Query("UPDATE User u SET u.active = false WHERE u.id = :id")
    int deactivateUser(@Param("id") Long id);

    @Query("SELECT u.role, COUNT(u) FROM User u GROUP BY u.role")
    List<Object[]> countGroupedByRole();
}
```

---

### Step 3: UserService with JPA

```java
@Service
@Transactional
public class UserService {

    private static final Logger log = LoggerFactory.getLogger(UserService.class);
    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public UserResponse createUser(CreateUserRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateEmailException(request.getEmail());
        }
        User user = new User(
            request.getName(),
            request.getEmail(),
            encodePassword(request.getPassword()),
            request.getRole() != null ? request.getRole() : "USER",
            request.getDepartment()
        );
        User saved = userRepository.save(user);
        log.info("User created with id: {}", saved.getId());
        return UserMapper.toResponse(saved);
    }

    @Transactional(readOnly = true) // optimization for read operations
    public UserResponse getUserById(Long id) {
        User user = userRepository.findById(id)
            .orElseThrow(() -> new UserNotFoundException(id));
        return UserMapper.toResponse(user);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
            .map(UserMapper::toResponse)
            .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<UserResponse> searchUsers(String keyword) {
        return userRepository.searchUsers(keyword).stream()
            .map(UserMapper::toResponse)
            .collect(Collectors.toList());
    }

    public UserResponse updateUser(Long id, UpdateUserRequest request) {
        User user = userRepository.findById(id)
            .orElseThrow(() -> new UserNotFoundException(id));

        user.setName(request.getName());
        if (request.getDepartment() != null) user.setDepartment(request.getDepartment());
        if (request.getRole() != null) user.setRole(request.getRole());

        return UserMapper.toResponse(userRepository.save(user));
    }

    public void deleteUser(Long id) {
        if (!userRepository.existsById(id)) throw new UserNotFoundException(id);
        userRepository.deleteById(id);
        log.info("User deleted: id={}", id);
    }

    public void deactivateUser(Long id) {
        int updated = userRepository.deactivateUser(id);
        if (updated == 0) throw new UserNotFoundException(id);
    }

    public Map<String, Long> getUserStats() {
        List<Object[]> results = userRepository.countGroupedByRole();
        Map<String, Long> stats = new LinkedHashMap<>();
        for (Object[] row : results) {
            stats.put((String) row[0], (Long) row[1]);
        }
        stats.put("total", userRepository.count());
        stats.put("active", userRepository.countByRole("USER")); // example
        return stats;
    }

    private String encodePassword(String raw) {
        return "hashed_" + raw; // use BCrypt in real app
    }
}
```

---

### Step 4: Controller with All Endpoints

```java
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<UserResponse>> getAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String role) {

        if (search != null) return ResponseEntity.ok(userService.searchUsers(search));
        if (role != null) return ResponseEntity.ok(userService.getUsersByRole(role));
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getUserById(id));
    }

    @PostMapping
    public ResponseEntity<UserResponse> create(@RequestBody CreateUserRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.createUser(req));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> update(
            @PathVariable Long id, @RequestBody UpdateUserRequest req) {
        return ResponseEntity.ok(userService.updateUser(id, req));
    }

    @PatchMapping("/{id}/deactivate")
    public ResponseEntity<Void> deactivate(@PathVariable Long id) {
        userService.deactivateUser(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Long>> stats() {
        return ResponseEntity.ok(userService.getUserStats());
    }
}
```

---

## ✅ Day 16 Checklist

- [ ] Understand JpaRepository methods
- [ ] Can write derived query methods (findBy, countBy, deleteBy)
- [ ] Used @Query for custom JPQL
- [ ] Used @Modifying for UPDATE/DELETE queries
- [ ] Used @PrePersist and @PreUpdate lifecycle hooks
- [ ] Used @Transactional and @Transactional(readOnly = true)
- [ ] Full CRUD API connected to MySQL
- [ ] Search endpoint working
- [ ] Stats endpoint using GROUP BY
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 17
**Topic:** Entity Relationships — @OneToMany, @ManyToOne (e.g., User → Posts)
