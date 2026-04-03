# ☕ Day 7 — Revision + Build: User Management CLI App

> **Week:** 1 of 4 | **Phase:** Java Core (Wrap-up)
> **Date:** April 9, 2026
> **Estimated Time:** 5 hours (Light day)

---

## 🎯 Goal for Today
Consolidate Week 1 knowledge by building a complete CLI-based User Management System. This is a **light-but-meaningful** day — less new content, more building and reviewing.

---

## 🌅 Morning Block — Quick Revision (1.5 hrs)

### Week 1 Review: What You've Learned

| Day | Topics | Confidence Check |
|-----|--------|-----------------|
| Day 1 | Variables, loops, methods, arrays | 😊 / 😐 / 😟 |
| Day 2 | Classes, objects, constructors, encapsulation | 😊 / 😐 / 😟 |
| Day 3 | Inheritance, polymorphism, abstract, interfaces | 😊 / 😐 / 😟 |
| Day 4 | ArrayList, HashMap, HashSet, Collections | 😊 / 😐 / 😟 |
| Day 5 | Exceptions, File I/O, Streams intro | 😊 / 😐 / 😟 |
| Day 6 | Lambdas, Streams deep dive, Optional | 😊 / 😐 / 😟 |

Mark each honestly. If any is 😟, spend 30 min on that topic.

---

### Java vs JavaScript — Final Comparison Table

| Concept | JavaScript | Java |
|---------|------------|------|
| Types | Dynamic | Static (declare type) |
| Null checks | `if (x !== null)` | `Optional<T>` or `!= null` |
| Array | `[]` | `int[]` or `ArrayList<T>` |
| Object/Map | `{}` or `Map` | `HashMap<K,V>` |
| Unique set | `Set` | `HashSet<T>` |
| Arrow fn | `(x) => x * 2` | `x -> x * 2` |
| .filter() | `.filter(fn)` | `.stream().filter(fn)` |
| .map() | `.map(fn)` | `.stream().map(fn)` |
| .reduce() | `.reduce(fn)` | `.stream().reduce(...)` |
| Promise/async | `Promise`, `async/await` | `CompletableFuture` |
| Class | `class` | `class` (same!) |
| Interface | TypeScript `interface` | `interface` |
| print | `console.log()` | `System.out.println()` |
| Template literal | `` `Hello ${name}` `` | `"Hello " + name` or `String.format` |

---

## 💻 Main Block — Build User Management CLI (3.5 hrs)

This mini-project combines **everything from Week 1**:
- OOP (Classes, Inheritance, Interfaces)
- Collections (ArrayList, HashMap)
- Streams & Lambdas
- Exception Handling

### Project Structure:
```
UserManagementCLI/
├── model/
│   ├── User.java
│   └── Role.java (enum)
├── exception/
│   ├── UserNotFoundException.java
│   └── DuplicateEmailException.java
├── service/
│   └── UserService.java
├── util/
│   └── DataGenerator.java
└── Main.java
```

---

### Step 1: User Model & Role Enum

```java
// model/Role.java
public enum Role {
    ADMIN, MANAGER, USER, GUEST;

    public boolean canDelete() {
        return this == ADMIN;
    }

    public boolean canCreate() {
        return this == ADMIN || this == MANAGER;
    }
}

// model/User.java
public class User {
    private int id;
    private String name;
    private String email;
    private Role role;
    private boolean active;
    private String department;

    public User(int id, String name, String email, Role role, String department) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role;
        this.department = department;
        this.active = true;
    }

    // Getters
    public int getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public Role getRole() { return role; }
    public boolean isActive() { return active; }
    public String getDepartment() { return department; }

    // Setters
    public void setName(String name) { this.name = name; }
    public void setEmail(String email) { this.email = email; }
    public void setRole(Role role) { this.role = role; }
    public void setActive(boolean active) { this.active = active; }

    @Override
    public String toString() {
        return String.format("[%d] %s (%s) | Role: %s | Dept: %s | Active: %s",
            id, name, email, role, department, active ? "Yes" : "No");
    }
}
```

---

### Step 2: Custom Exceptions

```java
// exception/UserNotFoundException.java
public class UserNotFoundException extends RuntimeException {
    private final int userId;
    public UserNotFoundException(int userId) {
        super("User not found with ID: " + userId);
        this.userId = userId;
    }
    public int getUserId() { return userId; }
}

// exception/DuplicateEmailException.java
public class DuplicateEmailException extends RuntimeException {
    public DuplicateEmailException(String email) {
        super("Email already registered: " + email);
    }
}
```

---

### Step 3: User Service (Core Logic)

```java
// service/UserService.java
import java.util.*;
import java.util.stream.*;

public class UserService {
    private final Map<Integer, User> usersById = new HashMap<>();
    private final Map<String, User> usersByEmail = new HashMap<>();
    private int nextId = 1;

    // ============ CREATE ============
    public User createUser(String name, String email, Role role, String department) {
        if (usersByEmail.containsKey(email.toLowerCase())) {
            throw new DuplicateEmailException(email);
        }
        User user = new User(nextId++, name, email, role, department);
        usersById.put(user.getId(), user);
        usersByEmail.put(email.toLowerCase(), user);
        return user;
    }

    // ============ READ ============
    public User findById(int id) {
        User user = usersById.get(id);
        if (user == null) throw new UserNotFoundException(id);
        return user;
    }

    public Optional<User> findByEmail(String email) {
        return Optional.ofNullable(usersByEmail.get(email.toLowerCase()));
    }

    public List<User> findAll() {
        return new ArrayList<>(usersById.values());
    }

    public List<User> findActive() {
        return usersById.values().stream()
            .filter(User::isActive)
            .sorted(Comparator.comparing(User::getName))
            .collect(Collectors.toList());
    }

    public List<User> findByRole(Role role) {
        return usersById.values().stream()
            .filter(u -> u.getRole() == role)
            .collect(Collectors.toList());
    }

    public List<User> findByDepartment(String department) {
        return usersById.values().stream()
            .filter(u -> u.getDepartment().equalsIgnoreCase(department))
            .collect(Collectors.toList());
    }

    // ============ UPDATE ============
    public User updateUser(int id, String name, String email) {
        User user = findById(id);

        if (!user.getEmail().equalsIgnoreCase(email)) {
            if (usersByEmail.containsKey(email.toLowerCase())) {
                throw new DuplicateEmailException(email);
            }
            usersByEmail.remove(user.getEmail().toLowerCase());
            usersByEmail.put(email.toLowerCase(), user);
            user.setEmail(email);
        }

        user.setName(name);
        return user;
    }

    public User changeRole(int id, Role newRole) {
        User user = findById(id);
        user.setRole(newRole);
        return user;
    }

    public void deactivateUser(int id) {
        User user = findById(id);
        user.setActive(false);
        System.out.println("User deactivated: " + user.getName());
    }

    // ============ DELETE ============
    public void deleteUser(int id) {
        User user = findById(id);
        usersById.remove(id);
        usersByEmail.remove(user.getEmail().toLowerCase());
        System.out.println("User deleted: " + user.getName());
    }

    // ============ ANALYTICS ============
    public Map<Role, Long> countByRole() {
        return usersById.values().stream()
            .collect(Collectors.groupingBy(User::getRole, Collectors.counting()));
    }

    public Map<String, List<User>> groupByDepartment() {
        return usersById.values().stream()
            .collect(Collectors.groupingBy(User::getDepartment));
    }

    public long countActive() {
        return usersById.values().stream()
            .filter(User::isActive)
            .count();
    }

    public List<String> getAllEmails() {
        return usersById.values().stream()
            .map(User::getEmail)
            .sorted()
            .collect(Collectors.toList());
    }

    public void printStats() {
        System.out.println("\n===== USER STATISTICS =====");
        System.out.println("Total Users: " + usersById.size());
        System.out.println("Active Users: " + countActive());
        System.out.println("\nBy Role:");
        countByRole().forEach((role, count) ->
            System.out.println("  " + role + ": " + count));
        System.out.println("\nBy Department:");
        groupByDepartment().forEach((dept, users) ->
            System.out.println("  " + dept + ": " + users.size()));
        System.out.println("===========================\n");
    }
}
```

---

### Step 4: Data Generator & Main Runner

```java
// util/DataGenerator.java
import java.util.Arrays;
import java.util.List;

public class DataGenerator {
    public static void populateSampleData(UserService service) {
        service.createUser("Alice Johnson", "alice@company.com", Role.ADMIN, "Engineering");
        service.createUser("Bob Smith", "bob@company.com", Role.MANAGER, "Sales");
        service.createUser("Carol White", "carol@company.com", Role.USER, "Engineering");
        service.createUser("Dave Brown", "dave@company.com", Role.USER, "HR");
        service.createUser("Eve Davis", "eve@company.com", Role.MANAGER, "Engineering");
        service.createUser("Frank Miller", "frank@company.com", Role.USER, "Sales");
        service.createUser("Grace Lee", "grace@company.com", Role.USER, "HR");
        service.createUser("Henry Wilson", "henry@company.com", Role.ADMIN, "IT");
    }
}

// Main.java
public class Main {
    private static UserService userService = new UserService();

    public static void main(String[] args) {
        System.out.println("========================================");
        System.out.println("  USER MANAGEMENT SYSTEM — WEEK 1 APP  ");
        System.out.println("========================================\n");

        // Seed data
        DataGenerator.populateSampleData(userService);
        System.out.println("Sample data loaded!\n");

        // ===== DEMO ALL OPERATIONS =====

        // 1. List all
        System.out.println("--- ALL USERS ---");
        userService.findAll().forEach(System.out::println);

        // 2. Find by ID
        System.out.println("\n--- FIND BY ID (3) ---");
        System.out.println(userService.findById(3));

        // 3. Find by email
        System.out.println("\n--- FIND BY EMAIL ---");
        userService.findByEmail("alice@company.com")
            .ifPresent(u -> System.out.println("Found: " + u));

        // 4. Filter by role
        System.out.println("\n--- ADMINS ONLY ---");
        userService.findByRole(Role.ADMIN).forEach(System.out::println);

        // 5. Filter by department
        System.out.println("\n--- ENGINEERING DEPT ---");
        userService.findByDepartment("Engineering").forEach(System.out::println);

        // 6. Update user
        System.out.println("\n--- UPDATE USER 2 ---");
        userService.updateUser(2, "Robert Smith", "robert@company.com");
        System.out.println(userService.findById(2));

        // 7. Change role
        System.out.println("\n--- PROMOTE USER 3 ---");
        userService.changeRole(3, Role.MANAGER);
        System.out.println(userService.findById(3));

        // 8. Deactivate
        System.out.println("\n--- DEACTIVATE USER 7 ---");
        userService.deactivateUser(7);

        // 9. Active users only
        System.out.println("\n--- ACTIVE USERS ---");
        userService.findActive().forEach(System.out::println);

        // 10. Print stats
        userService.printStats();

        // 11. Error handling demo
        System.out.println("--- ERROR HANDLING ---");
        try {
            userService.findById(999); // doesn't exist
        } catch (UserNotFoundException e) {
            System.out.println("Caught: " + e.getMessage());
        }

        try {
            userService.createUser("Duplicate", "alice@company.com", Role.USER, "Sales");
        } catch (DuplicateEmailException e) {
            System.out.println("Caught: " + e.getMessage());
        }

        // 12. Delete
        System.out.println("\n--- DELETE USER 8 ---");
        userService.deleteUser(8);
        System.out.println("Users after delete: " + userService.findAll().size());

        // 13. All emails
        System.out.println("\n--- ALL EMAILS ---");
        System.out.println(userService.getAllEmails());
    }
}
```

---

## 🌙 Evening Block (30 min) — Week 1 Wrap-Up

### What You've Built This Week:
- ✅ Calculator, FizzBuzz, Pattern programs
- ✅ User, Product, BankAccount, Student classes
- ✅ Class hierarchies with inheritance
- ✅ Payment system with interfaces
- ✅ Collections (List, Set, Map) operations
- ✅ File I/O + CSV operations
- ✅ Stream + Lambda analytics
- ✅ Full CLI User Management App

### Prepare for Week 2 Mindset:
Tomorrow you start **Spring Boot** — the most exciting part!

Key mental shift:
- Your CLI app's `UserService` → Spring Boot `@Service`
- Your `Main.java` → REST Controller (`@RestController`)
- Your `User` model → JPA Entity
- Your `HashMap` storage → Database via JPA Repository

> You're not starting over — you're upgrading what you already built!

---

## ✅ Day 7 Checklist

- [ ] Did honest self-assessment of Week 1 topics
- [ ] Created User model with Role enum
- [ ] Created custom exceptions
- [ ] Built complete UserService with all CRUD + analytics
- [ ] Built Main demo runner showing all features
- [ ] Tested error handling scenarios
- [ ] Pushed complete project to GitHub with README
- [ ] Ready for Spring Boot (Week 2)!

---

## 🔮 Tomorrow: Day 8
**Topic:** What is Spring Boot + Create first project + Run it!
Week 2 starts. Get excited — this is where React devs shine!
