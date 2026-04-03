# ☕ Day 5 — Exception Handling + File I/O + Intro to Streams

> **Week:** 1 of 4 | **Phase:** Java Core
> **Date:** April 7, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Handle errors gracefully, read/write files, and get a first taste of Java Streams. These are critical for Spring Boot APIs.

---

## 🌅 Morning Block — Exception Handling (1.5 hrs)

### What is an Exception?
When something goes wrong in Java, it throws an **exception** — a special object describing the error. If uncaught, it crashes the program.

```javascript
// JavaScript try-catch — similar!
try {
    const result = someFunction();
} catch (error) {
    console.error("Error:", error.message);
} finally {
    console.log("Always runs");
}
```

```java
// Java try-catch-finally
try {
    int result = 10 / 0; // throws ArithmeticException
    String str = null;
    str.length();        // throws NullPointerException
} catch (ArithmeticException e) {
    System.out.println("Math error: " + e.getMessage());
} catch (NullPointerException e) {
    System.out.println("Null error: " + e.getMessage());
} catch (Exception e) {
    System.out.println("General error: " + e.getMessage());
} finally {
    System.out.println("This ALWAYS runs — good for cleanup");
}
```

---

### Exception Hierarchy

```
Throwable
├── Error (don't catch — JVM issues)
│   ├── OutOfMemoryError
│   └── StackOverflowError
└── Exception
    ├── Checked Exceptions (must handle)
    │   ├── IOException
    │   ├── SQLException
    │   └── FileNotFoundException
    └── RuntimeException (unchecked — optional to handle)
        ├── NullPointerException
        ├── ArrayIndexOutOfBoundsException
        ├── ArithmeticException
        ├── IllegalArgumentException
        └── ClassCastException
```

---

### Checked vs Unchecked Exceptions

```java
// Checked — compiler FORCES you to handle it
public void readFile(String path) throws IOException { // must declare
    FileReader file = new FileReader(path); // might throw FileNotFoundException
}

// Unchecked — optional (but good practice to handle)
public int divide(int a, int b) {
    if (b == 0) throw new ArithmeticException("Cannot divide by zero");
    return a / b;
}
```

---

### Custom Exceptions (Very important for Spring Boot!)

```java
// Custom checked exception
public class UserNotFoundException extends RuntimeException {
    private int userId;

    public UserNotFoundException(int userId) {
        super("User not found with ID: " + userId);
        this.userId = userId;
    }

    public int getUserId() { return userId; }
}

// Custom checked exception
public class InsufficientFundsException extends Exception {
    private double required;
    private double available;

    public InsufficientFundsException(double required, double available) {
        super("Insufficient funds. Required: " + required + ", Available: " + available);
        this.required = required;
        this.available = available;
    }
}

// Using custom exceptions
public class UserService {
    private Map<Integer, User> users = new HashMap<>();

    public User findUser(int id) {
        User user = users.get(id);
        if (user == null) {
            throw new UserNotFoundException(id); // unchecked
        }
        return user;
    }

    public void withdraw(BankAccount account, double amount) throws InsufficientFundsException {
        if (account.getBalance() < amount) {
            throw new InsufficientFundsException(amount, account.getBalance());
        }
        account.setBalance(account.getBalance() - amount);
    }
}
```

---

### Multi-catch and Try-with-Resources

```java
// Multi-catch (Java 7+)
try {
    riskyOperation();
} catch (IOException | SQLException e) {
    System.out.println("IO or DB error: " + e.getMessage());
}

// Try-with-resources — auto-closes resources!
// Like JS 'using' or Python 'with'
try (FileReader reader = new FileReader("file.txt");
     BufferedReader br = new BufferedReader(reader)) {
    String line = br.readLine();
    // reader auto-closed when block exits
} catch (IOException e) {
    System.out.println("File error: " + e.getMessage());
}
```

---

## 💻 Main Block

### File I/O (1 hr)

```java
import java.io.*;
import java.nio.file.*;
import java.util.List;

public class FileOperations {

    // Write to file
    public static void writeFile(String filename, String content) {
        try (FileWriter writer = new FileWriter(filename);
             BufferedWriter bw = new BufferedWriter(writer)) {
            bw.write(content);
            System.out.println("File written: " + filename);
        } catch (IOException e) {
            System.out.println("Error writing file: " + e.getMessage());
        }
    }

    // Append to file
    public static void appendToFile(String filename, String content) {
        try (FileWriter writer = new FileWriter(filename, true); // true = append mode
             BufferedWriter bw = new BufferedWriter(writer)) {
            bw.newLine();
            bw.write(content);
        } catch (IOException e) {
            e.printStackTrace();
        }
    }

    // Read entire file
    public static String readFile(String filename) {
        StringBuilder content = new StringBuilder();
        try (FileReader reader = new FileReader(filename);
             BufferedReader br = new BufferedReader(reader)) {
            String line;
            while ((line = br.readLine()) != null) {
                content.append(line).append("\n");
            }
        } catch (FileNotFoundException e) {
            System.out.println("File not found: " + filename);
        } catch (IOException e) {
            e.printStackTrace();
        }
        return content.toString();
    }

    // Modern NIO approach (Java 7+) — much cleaner!
    public static void writeFileModern(String filename, String content) throws IOException {
        Path path = Paths.get(filename);
        Files.writeString(path, content);
    }

    public static String readFileModern(String filename) throws IOException {
        Path path = Paths.get(filename);
        return Files.readString(path);
    }

    public static List<String> readLines(String filename) throws IOException {
        return Files.readAllLines(Paths.get(filename));
    }

    public static void main(String[] args) {
        // Write
        writeFile("users.txt", "Alice\nBob\nCharlie\nDiana");

        // Read
        String content = readFile("users.txt");
        System.out.println("File content:\n" + content);

        // Append
        appendToFile("users.txt", "Eve");

        // Check existence
        System.out.println("File exists: " + new File("users.txt").exists());
    }
}
```

**CSV File Operations (practical!):**
```java
import java.io.*;
import java.util.ArrayList;
import java.util.List;

public class CsvHandler {
    public static void writeUsersToCSV(List<User> users, String filename) {
        try (PrintWriter writer = new PrintWriter(new FileWriter(filename))) {
            writer.println("id,name,email,role"); // header
            for (User user : users) {
                writer.printf("%d,%s,%s,%s%n",
                    user.getId(), user.getName(), user.getEmail(), user.getRole());
            }
            System.out.println("CSV written: " + filename);
        } catch (IOException e) {
            System.out.println("Error: " + e.getMessage());
        }
    }

    public static List<User> readUsersFromCSV(String filename) {
        List<User> users = new ArrayList<>();
        try (BufferedReader br = new BufferedReader(new FileReader(filename))) {
            String line;
            boolean firstLine = true;
            while ((line = br.readLine()) != null) {
                if (firstLine) { firstLine = false; continue; } // skip header
                String[] parts = line.split(",");
                if (parts.length == 4) {
                    users.add(new User(
                        Integer.parseInt(parts[0].trim()),
                        parts[1].trim(),
                        parts[2].trim(),
                        parts[3].trim()
                    ));
                }
            }
        } catch (IOException e) {
            e.printStackTrace();
        }
        return users;
    }
}
```

---

### Intro to Streams (1.5 hrs — IMPORTANT)

Streams are the most important concept bridging JS to Java. They ARE Java's `.filter()`, `.map()`, `.reduce()`.

```javascript
// JavaScript array methods
const users = [...];
const activeAdmins = users
    .filter(u => u.role === 'ADMIN' && u.isActive)
    .map(u => u.name)
    .sort();
```

```java
// Java Streams — identical concept!
List<User> users = ...;
List<String> activeAdmins = users.stream()
    .filter(u -> u.getRole().equals("ADMIN") && u.isActive())
    .map(User::getName)
    .sorted()
    .collect(Collectors.toList());
```

**Stream Pipeline:**
```
Source → Intermediate Operations → Terminal Operation
List    → filter, map, sorted     → collect, forEach, count
```

**Basic Operations:**
```java
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

List<Integer> numbers = Arrays.asList(5, 2, 8, 1, 9, 3, 7, 4, 6, 10);

// filter — keep matching elements
List<Integer> evens = numbers.stream()
    .filter(n -> n % 2 == 0)
    .collect(Collectors.toList()); // [2, 8, 4, 6, 10]

// map — transform each element
List<Integer> doubled = numbers.stream()
    .map(n -> n * 2)
    .collect(Collectors.toList()); // [10, 4, 16, ...]

// sorted
List<Integer> sorted = numbers.stream()
    .sorted()
    .collect(Collectors.toList()); // [1, 2, 3, ...]

// reduce — combine into single value
int sum = numbers.stream()
    .reduce(0, Integer::sum); // 55

// count
long count = numbers.stream()
    .filter(n -> n > 5)
    .count(); // 5

// findFirst
Optional<Integer> first = numbers.stream()
    .filter(n -> n > 7)
    .findFirst(); // Optional[8]

first.ifPresent(n -> System.out.println("Found: " + n));

// anyMatch, allMatch, noneMatch
boolean anyBig = numbers.stream().anyMatch(n -> n > 9);   // true
boolean allPos = numbers.stream().allMatch(n -> n > 0);    // true
boolean noneNeg = numbers.stream().noneMatch(n -> n < 0);  // true

// min, max
Optional<Integer> max = numbers.stream().max(Integer::compare); // 10
Optional<Integer> min = numbers.stream().min(Integer::compare); // 1
```

---

## 🏗️ Practice: Exception + Stream Combo (1 hr)

```java
import java.util.*;
import java.util.stream.*;

public class UserStreamDemo {
    private static List<User> getUsers() {
        return Arrays.asList(
            new User(1, "Alice", "alice@mail.com", "ADMIN"),
            new User(2, "Bob", "bob@mail.com", "USER"),
            new User(3, "Carol", "carol@mail.com", "ADMIN"),
            new User(4, "Dave", "dave@mail.com", "USER"),
            new User(5, "Eve", "eve@mail.com", "USER")
        );
    }

    public static void main(String[] args) {
        List<User> users = getUsers();

        // 1. Get all admin names (sorted)
        List<String> adminNames = users.stream()
            .filter(u -> u.getRole().equals("ADMIN"))
            .map(User::getName)
            .sorted()
            .collect(Collectors.toList());
        System.out.println("Admins: " + adminNames);

        // 2. Count users by role
        Map<String, Long> countByRole = users.stream()
            .collect(Collectors.groupingBy(User::getRole, Collectors.counting()));
        System.out.println("Role counts: " + countByRole);

        // 3. Find user by ID or throw
        User user = users.stream()
            .filter(u -> u.getId() == 3)
            .findFirst()
            .orElseThrow(() -> new RuntimeException("User not found"));
        System.out.println("Found: " + user.getName());

        // 4. Get all emails as comma-separated string
        String emails = users.stream()
            .map(User::getEmail)
            .collect(Collectors.joining(", "));
        System.out.println("Emails: " + emails);

        // 5. Get distinct roles
        List<String> roles = users.stream()
            .map(User::getRole)
            .distinct()
            .collect(Collectors.toList());
        System.out.println("Roles: " + roles);
    }
}
```

---

## 🌙 Evening Block — Revision

### Exception Handling Rules:
1. Never swallow exceptions silently (`catch(Exception e) {}` with empty body is BAD)
2. Use custom exceptions to provide context
3. `finally` block always runs — good for cleanup
4. `try-with-resources` = best for files/connections

### Stream Rules:
1. Streams are **lazy** — nothing runs until terminal operation
2. Streams can only be consumed **once**
3. Original collection is **not modified** — streams return new data
4. Use `collect(Collectors.toList())` to get results back as a list

---

## ✅ Day 5 Checklist

- [ ] Understand try-catch-finally
- [ ] Understand checked vs unchecked exceptions
- [ ] Created custom exceptions (UserNotFoundException)
- [ ] Used try-with-resources for file handling
- [ ] Read and wrote files
- [ ] Created CSV reader/writer
- [ ] Understand Stream pipeline concept
- [ ] Used filter, map, collect on streams
- [ ] Practiced groupingBy, counting, joining
- [ ] Pushed code to GitHub

---

## 🔮 Tomorrow: Day 6
**Topic:** Deep Dive — Streams & Lambda (filter, map, reduce, groupBy, flatMap)
This is the MOST important day this week — don't skip!
