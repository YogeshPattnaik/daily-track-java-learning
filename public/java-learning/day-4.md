# ☕ Day 4 — Collections: List, Set, Map

> **Week:** 1 of 4 | **Phase:** Java Core
> **Date:** April 6, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Master Java's most-used data structures. By end of day, you'll store users, filter by role, sort by name, deduplicate emails, and build a simple in-memory cache — skills directly used in Spring Boot.

---

## 📊 JavaScript → Java Collections Map

| JavaScript | Java Equivalent | Use Case |
|------------|-----------------|----------|
| `Array []` | `ArrayList<T>` | Ordered list, duplicates allowed |
| `Set` | `HashSet<T>` | Unique values, no order |
| `Map` / `Object {}` | `HashMap<K,V>` | Key-value pairs |
| `Array` (sorted) | `TreeSet<T>` | Sorted unique values |
| `Map` (ordered) | `LinkedHashMap<K,V>` | Key-value with insertion order |

---

## 🌅 Morning Block — Theory

### Java Generics (`<T>`)

Before collections, understand generics:
```java
// Without generics — dangerous! (Can put anything in)
ArrayList list = new ArrayList();
list.add("Hello");
list.add(42);        // mixed types = bugs!
String s = (String) list.get(1); // ClassCastException!

// With generics — type-safe
ArrayList<String> names = new ArrayList<>();
names.add("Alice");
names.add("Bob");
// names.add(42); // ❌ Compile error! Caught early.
String name = names.get(0); // No cast needed
```

---

## 💻 Main Block — All Collections with Practice

### 1. ArrayList (1 hr)

The go-to collection — like JavaScript Array:

```java
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class ArrayListDemo {
    public static void main(String[] args) {
        // Create
        List<String> fruits = new ArrayList<>();

        // Add
        fruits.add("Mango");
        fruits.add("Apple");
        fruits.add("Banana");
        fruits.add("Orange");
        fruits.add(1, "Grapes"); // add at index 1

        // Access
        System.out.println(fruits.get(0));      // Mango
        System.out.println(fruits.size());      // 5 (not .length!)

        // Update
        fruits.set(2, "Watermelon");

        // Remove
        fruits.remove("Banana");        // by value
        fruits.remove(0);               // by index

        // Check
        System.out.println(fruits.contains("Apple"));  // true
        System.out.println(fruits.isEmpty());          // false

        // Iterate
        for (String fruit : fruits) {
            System.out.println(fruit);
        }

        // Sort
        Collections.sort(fruits);               // alphabetical
        Collections.sort(fruits, Collections.reverseOrder()); // reverse

        // Convert to array
        String[] fruitArray = fruits.toArray(new String[0]);

        // Clear
        fruits.clear();
    }
}
```

**ArrayList with Objects:**
```java
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public class UserList {
    public static void main(String[] args) {
        List<User> users = new ArrayList<>();
        users.add(new User(1, "Charlie", "charlie@mail.com", "USER"));
        users.add(new User(2, "Alice", "alice@mail.com", "ADMIN"));
        users.add(new User(3, "Bob", "bob@mail.com", "USER"));
        users.add(new User(4, "Diana", "diana@mail.com", "ADMIN"));

        // Sort by name
        users.sort(Comparator.comparing(User::getName));

        // Sort by id descending
        users.sort(Comparator.comparing(User::getId).reversed());

        // Print all
        users.forEach(u -> System.out.println(u.getName() + " - " + u.getRole()));

        // Filter admins manually (proper way = Streams, covered Day 5-6)
        List<User> admins = new ArrayList<>();
        for (User u : users) {
            if (u.getRole().equals("ADMIN")) {
                admins.add(u);
            }
        }
        System.out.println("Admin count: " + admins.size());
    }
}
```

---

### 2. LinkedList (20 min)

Use when you need frequent inserts/removes at beginning or end:

```java
import java.util.LinkedList;
import java.util.Queue;
import java.util.Deque;

// As a Queue (FIFO)
Queue<String> taskQueue = new LinkedList<>();
taskQueue.offer("Task 1");
taskQueue.offer("Task 2");
taskQueue.offer("Task 3");
System.out.println(taskQueue.poll()); // removes and returns "Task 1"
System.out.println(taskQueue.peek()); // peeks at "Task 2", doesn't remove

// As a Stack (LIFO)
Deque<String> stack = new LinkedList<>();
stack.push("First");
stack.push("Second");
stack.push("Third");
System.out.println(stack.pop()); // "Third" — LIFO
```

---

### 3. HashSet (45 min)

For unique values — no duplicates, no guaranteed order:

```java
import java.util.HashSet;
import java.util.Set;

public class SetDemo {
    public static void main(String[] args) {
        Set<String> uniqueTags = new HashSet<>();

        uniqueTags.add("java");
        uniqueTags.add("spring");
        uniqueTags.add("java");    // duplicate — silently ignored!
        uniqueTags.add("backend");

        System.out.println(uniqueTags.size()); // 3, not 4
        System.out.println(uniqueTags.contains("java")); // true

        uniqueTags.remove("spring");

        // Iterate (order not guaranteed)
        for (String tag : uniqueTags) {
            System.out.println(tag);
        }
    }
}
```

**Real-World Use: Remove duplicate emails:**
```java
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class DuplicateRemover {
    public static List<String> removeDuplicateEmails(List<String> emails) {
        Set<String> seen = new HashSet<>();
        List<String> unique = new ArrayList<>();
        for (String email : emails) {
            if (seen.add(email.toLowerCase())) { // .add returns false if duplicate
                unique.add(email);
            }
        }
        return unique;
    }

    public static void main(String[] args) {
        List<String> emails = List.of(
            "alice@mail.com", "bob@mail.com", "ALICE@MAIL.COM", "charlie@mail.com"
        );
        System.out.println(removeDuplicateEmails(emails));
        // [alice@mail.com, bob@mail.com, charlie@mail.com]
    }
}
```

---

### 4. HashMap (1 hr)

Like JavaScript objects / Maps:

```java
import java.util.HashMap;
import java.util.Map;

public class HashMapDemo {
    public static void main(String[] args) {
        Map<String, Integer> wordCount = new HashMap<>();

        // Put (add/update)
        wordCount.put("hello", 1);
        wordCount.put("world", 2);
        wordCount.put("java", 3);
        wordCount.put("hello", 5); // overwrites existing

        // Get
        System.out.println(wordCount.get("java"));        // 3
        System.out.println(wordCount.get("python"));      // null

        // Safe get with default
        int count = wordCount.getOrDefault("python", 0); // 0

        // Check existence
        System.out.println(wordCount.containsKey("world"));   // true
        System.out.println(wordCount.containsValue(3));       // true

        // Remove
        wordCount.remove("world");

        // Iterate over entries
        for (Map.Entry<String, Integer> entry : wordCount.entrySet()) {
            System.out.println(entry.getKey() + " -> " + entry.getValue());
        }

        // Iterate over just keys
        for (String key : wordCount.keySet()) {
            System.out.println(key);
        }

        // Size
        System.out.println(wordCount.size()); // 2
    }
}
```

**Real-World: User Registry (Map as database)**
```java
import java.util.HashMap;
import java.util.Map;
import java.util.ArrayList;
import java.util.List;

public class UserRegistry {
    private Map<Integer, User> usersById = new HashMap<>();
    private Map<String, User> usersByEmail = new HashMap<>();

    public void addUser(User user) {
        usersById.put(user.getId(), user);
        usersByEmail.put(user.getEmail(), user);
        System.out.println("Added user: " + user.getName());
    }

    public User findById(int id) {
        return usersById.get(id);
    }

    public User findByEmail(String email) {
        return usersByEmail.get(email.toLowerCase());
    }

    public void removeUser(int id) {
        User user = usersById.remove(id);
        if (user != null) {
            usersByEmail.remove(user.getEmail());
            System.out.println("Removed: " + user.getName());
        }
    }

    public List<User> getAllUsers() {
        return new ArrayList<>(usersById.values());
    }

    public int getTotalUsers() {
        return usersById.size();
    }

    // Group users by role
    public Map<String, List<User>> groupByRole() {
        Map<String, List<User>> grouped = new HashMap<>();
        for (User user : usersById.values()) {
            grouped.computeIfAbsent(user.getRole(), k -> new ArrayList<>()).add(user);
        }
        return grouped;
    }
}
```

**Test:**
```java
public class Main {
    public static void main(String[] args) {
        UserRegistry registry = new UserRegistry();

        registry.addUser(new User(1, "Alice", "alice@mail.com", "ADMIN"));
        registry.addUser(new User(2, "Bob", "bob@mail.com", "USER"));
        registry.addUser(new User(3, "Carol", "carol@mail.com", "USER"));
        registry.addUser(new User(4, "Dave", "dave@mail.com", "ADMIN"));

        System.out.println("Found: " + registry.findById(2).getName());
        System.out.println("By email: " + registry.findByEmail("alice@mail.com").getName());

        Map<String, List<User>> grouped = registry.groupByRole();
        for (Map.Entry<String, List<User>> entry : grouped.entrySet()) {
            System.out.println(entry.getKey() + ": " + entry.getValue().size() + " users");
        }
    }
}
```

---

### 5. TreeMap & LinkedHashMap (20 min)

```java
import java.util.TreeMap;
import java.util.LinkedHashMap;

// TreeMap — sorted by key
TreeMap<String, Integer> sorted = new TreeMap<>();
sorted.put("banana", 3);
sorted.put("apple", 1);
sorted.put("cherry", 2);
// Iterates in alphabetical order: apple, banana, cherry

// LinkedHashMap — maintains insertion order
LinkedHashMap<String, Integer> ordered = new LinkedHashMap<>();
ordered.put("first", 1);
ordered.put("second", 2);
ordered.put("third", 3);
// Iterates in order: first, second, third
```

---

### 6. Collections Utility Class (20 min)

```java
import java.util.Collections;
import java.util.List;
import java.util.ArrayList;

List<Integer> numbers = new ArrayList<>(List.of(5, 2, 8, 1, 9, 3));

Collections.sort(numbers);               // [1, 2, 3, 5, 8, 9]
Collections.reverse(numbers);            // [9, 8, 5, 3, 2, 1]
Collections.shuffle(numbers);            // random order
System.out.println(Collections.min(numbers)); // smallest
System.out.println(Collections.max(numbers)); // largest
Collections.fill(numbers, 0);            // fill all with 0
Collections.frequency(numbers, 5);       // count of 5
```

---

## 🏗️ Practice Project — Product Inventory Manager (1 hr)

Build a complete in-memory product management system using collections:

```java
import java.util.*;

public class InventoryManager {
    private Map<Integer, Product> products = new HashMap<>();
    private Map<String, List<Product>> categoryIndex = new HashMap<>();
    private Set<String> categories = new HashSet<>();
    private int nextId = 1;

    public void addProduct(String name, double price, int stock, String category) {
        Product p = new Product(nextId++, name, price, stock, category);
        products.put(p.getId(), p);
        categories.add(category);
        categoryIndex.computeIfAbsent(category, k -> new ArrayList<>()).add(p);
        System.out.println("Added: " + p.getName());
    }

    public List<Product> getByCategory(String category) {
        return categoryIndex.getOrDefault(category, new ArrayList<>());
    }

    public List<Product> getProductsUnderPrice(double maxPrice) {
        List<Product> result = new ArrayList<>();
        for (Product p : products.values()) {
            if (p.getPrice() <= maxPrice) result.add(p);
        }
        result.sort(Comparator.comparing(Product::getPrice));
        return result;
    }

    public Set<String> getAllCategories() {
        return categories;
    }

    public void displayAll() {
        List<Product> sorted = new ArrayList<>(products.values());
        sorted.sort(Comparator.comparing(Product::getName));
        for (Product p : sorted) {
            System.out.println(p);
        }
    }

    public static void main(String[] args) {
        InventoryManager inv = new InventoryManager();
        inv.addProduct("Laptop", 75000, 10, "Electronics");
        inv.addProduct("Phone", 30000, 25, "Electronics");
        inv.addProduct("T-Shirt", 500, 100, "Clothing");
        inv.addProduct("Jeans", 1500, 50, "Clothing");
        inv.addProduct("Headphones", 5000, 30, "Electronics");

        System.out.println("\n--- Electronics ---");
        inv.getByCategory("Electronics").forEach(System.out::println);

        System.out.println("\n--- Under 10000 ---");
        inv.getProductsUnderPrice(10000).forEach(System.out::println);

        System.out.println("\n--- All Categories ---");
        System.out.println(inv.getAllCategories());
    }
}
```

---

## 🌙 Evening Block — Revision

### When to Use Which Collection:

| Scenario | Use |
|----------|-----|
| Ordered list with duplicates | `ArrayList` |
| Fast lookup by key | `HashMap` |
| Unique values | `HashSet` |
| Sorted keys | `TreeMap` |
| Insertion-order Map | `LinkedHashMap` |
| Queue / Stack behavior | `LinkedList` |

---

## ✅ Day 4 Checklist

- [ ] Understand `ArrayList` CRUD operations
- [ ] Understand `HashSet` for unique values
- [ ] Understand `HashMap` key-value operations
- [ ] Built UserRegistry with two maps
- [ ] Built InventoryManager with multiple collections
- [ ] Understand when to use each collection
- [ ] Pushed code to GitHub

---

## 🔮 Tomorrow: Day 5
**Topic:** Exception Handling + File I/O + Intro to Streams & Lambdas
