# ☕ Day 15 — Database Setup + Spring Data JPA Introduction

> **Week:** 3 of 4 | **Phase:** Database + Real Backend
> **Date:** April 17, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Set up MySQL/PostgreSQL locally, connect Spring Boot to it, and understand what JPA/Hibernate does for you.

---

## 🌅 Morning Block — What is JPA? (1.5 hrs)

### The Problem Without JPA

Writing raw SQL for every operation:
```java
// Without JPA — manual SQL
Connection conn = DriverManager.getConnection("jdbc:mysql://...");
PreparedStatement stmt = conn.prepareStatement(
    "INSERT INTO users (name, email, role) VALUES (?, ?, ?)"
);
stmt.setString(1, user.getName());
stmt.setString(2, user.getEmail());
stmt.setString(3, user.getRole());
stmt.executeUpdate();
// You write SQL for every CRUD operation!
```

### JPA to the Rescue

JPA (Java Persistence API) maps Java objects to database tables:
```java
// With JPA — no SQL needed for basic operations!
@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String email;
    private String role;
}

// Repository handles SQL automatically
public interface UserRepository extends JpaRepository<User, Long> {
    // Spring generates: SELECT * FROM users WHERE email = ?
    Optional<User> findByEmail(String email);
}

// Service usage
userRepository.save(user);          // INSERT
userRepository.findById(1L);        // SELECT WHERE id = 1
userRepository.findAll();           // SELECT *
userRepository.deleteById(1L);      // DELETE WHERE id = 1
```

### Hibernate
Hibernate is the JPA **implementation** — JPA is the interface, Hibernate does the actual work.

---

## 💻 Main Block — Setup & First Entity (3.5 hrs)

### Step 1: Install MySQL (if not already)

**Option A: MySQL Workbench (GUI)**
1. Download from: https://dev.mysql.com/downloads/
2. Install MySQL Server + Workbench
3. Set root password: `root123`
4. Create database: `CREATE DATABASE userdb;`

**Option B: Docker (Easiest!)**
```bash
docker run --name mysql-dev -e MYSQL_ROOT_PASSWORD=root123 \
    -e MYSQL_DATABASE=userdb -p 3306:3306 -d mysql:8
```

**Verify:**
```sql
-- In MySQL Workbench or terminal
SHOW DATABASES;
USE userdb;
```

---

### Step 2: Add Dependencies to pom.xml

```xml
<!-- JPA (includes Hibernate) -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-data-jpa</artifactId>
</dependency>

<!-- MySQL Driver -->
<dependency>
    <groupId>com.mysql</groupId>
    <artifactId>mysql-connector-j</artifactId>
    <scope>runtime</scope>
</dependency>

<!-- H2 for testing (optional) -->
<dependency>
    <groupId>com.h2database</groupId>
    <artifactId>h2</artifactId>
    <scope>test</scope>
</dependency>
```

---

### Step 3: Configure Database Connection

```properties
# application.properties

# Database
spring.datasource.url=jdbc:mysql://localhost:3306/userdb?useSSL=false&allowPublicKeyRetrieval=true
spring.datasource.username=root
spring.datasource.password=root123
spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver

# JPA / Hibernate
spring.jpa.hibernate.ddl-auto=update       # auto create/update tables
spring.jpa.show-sql=true                   # print SQL in console
spring.jpa.properties.hibernate.format_sql=true
spring.jpa.database-platform=org.hibernate.dialect.MySQL8Dialect
```

`ddl-auto` options:
- `create` — drop and recreate tables on startup (use in dev)
- `update` — update schema without dropping data
- `validate` — validate schema, don't change
- `none` — do nothing (use in prod)
- `create-drop` — create on start, drop on end

---

### Step 4: Create Your First JPA Entity

```java
package com.learning.userapi.entity;

import jakarta.persistence.*;

@Entity                          // This class maps to a DB table
@Table(name = "users")           // Table name in DB
public class User {

    @Id                          // Primary key
    @GeneratedValue(strategy = GenerationType.IDENTITY) // AUTO_INCREMENT
    private Long id;

    @Column(name = "name", nullable = false, length = 100)
    private String name;

    @Column(name = "email", unique = true, nullable = false, length = 150)
    private String email;

    @Column(name = "password", nullable = false)
    private String password;

    @Column(name = "role", length = 20)
    private String role = "USER";

    @Column(name = "active")
    private boolean active = true;

    // Default constructor — REQUIRED by JPA
    public User() {}

    public User(String name, String email, String password, String role) {
        this.name = name;
        this.email = email;
        this.password = password;
        this.role = role;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getPassword() { return password; }
    public String getRole() { return role; }
    public boolean isActive() { return active; }

    public void setId(Long id) { this.id = id; }
    public void setName(String name) { this.name = name; }
    public void setEmail(String email) { this.email = email; }
    public void setPassword(String password) { this.password = password; }
    public void setRole(String role) { this.role = role; }
    public void setActive(boolean active) { this.active = active; }

    @Override
    public String toString() {
        return "User{id=" + id + ", name='" + name + "', role='" + role + "'}";
    }
}
```

---

### Step 5: Create JPA Repository

```java
package com.learning.userapi.repository;

import com.learning.userapi.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    // JpaRepository gives you for FREE:
    // save(), findById(), findAll(), deleteById(), count(), existsById(), etc.

    // Spring generates SQL from method names!
    Optional<User> findByEmail(String email);                  // SELECT * WHERE email = ?
    List<User> findByRole(String role);                        // SELECT * WHERE role = ?
    List<User> findByActive(boolean active);                   // SELECT * WHERE active = ?
    List<User> findByNameContaining(String name);              // SELECT * WHERE name LIKE ?
    List<User> findByRoleAndActive(String role, boolean active); // WHERE role = ? AND active = ?
    boolean existsByEmail(String email);                       // SELECT EXISTS WHERE email = ?
    long countByRole(String role);                             // SELECT COUNT WHERE role = ?
    List<User> findByNameOrderByEmailAsc(String name);         // ORDER BY email ASC
}
```

---

### Step 6: Run and Verify Table Creation

Start the app. Check MySQL:
```sql
USE userdb;
SHOW TABLES;
DESCRIBE users;
```

You should see the `users` table created automatically!

---

### Step 7: Test with Data Loader

```java
package com.learning.userapi.config;

import com.learning.userapi.entity.User;
import com.learning.userapi.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

@Configuration
public class DataLoader {

    @Bean
    @Profile("dev") // Only runs in dev profile
    public CommandLineRunner loadData(UserRepository userRepository) {
        return args -> {
            if (userRepository.count() == 0) { // Don't duplicate on restart
                userRepository.save(new User("Alice Johnson", "alice@example.com", "pass123", "ADMIN"));
                userRepository.save(new User("Bob Smith", "bob@example.com", "pass123", "USER"));
                userRepository.save(new User("Carol White", "carol@example.com", "pass123", "USER"));
                System.out.println("Sample data loaded: " + userRepository.count() + " users");
            }
        };
    }
}
```

---

### Step 8: Simple Service Using JPA Repository

```java
@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User createUser(String name, String email, String password, String role) {
        if (userRepository.existsByEmail(email)) {
            throw new RuntimeException("Email already exists: " + email);
        }
        return userRepository.save(new User(name, email, password, role));
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public User getUserById(Long id) {
        return userRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("User not found: " + id));
    }

    public void deleteUser(Long id) {
        if (!userRepository.existsById(id)) {
            throw new RuntimeException("User not found: " + id);
        }
        userRepository.deleteById(id);
    }
}
```

---

## 🌙 Evening Block — JPA Annotations Cheat Sheet

| Annotation | Purpose |
|------------|---------|
| `@Entity` | Marks class as JPA entity |
| `@Table(name="tbl")` | Custom table name |
| `@Id` | Primary key field |
| `@GeneratedValue` | Auto-generate ID |
| `@Column(...)` | Column customization |
| `@Transient` | Not persisted to DB |
| `@OneToMany` | One entity has many |
| `@ManyToOne` | Many entities belong to one |
| `@ManyToMany` | Many-to-many relationship |
| `@JoinColumn` | Specify the FK column |

---

## ✅ Day 15 Checklist

- [ ] MySQL installed and running
- [ ] Created `userdb` database
- [ ] Added JPA + MySQL dependencies to pom.xml
- [ ] Configured application.properties for DB
- [ ] Created User entity with @Entity, @Id, @Column
- [ ] Created UserRepository extending JpaRepository
- [ ] App starts and creates table automatically
- [ ] Added DataLoader with sample data
- [ ] Tested findByEmail, findByRole queries
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 16
**Topic:** Spring Data JPA — Entities, relationships, and query methods in depth
