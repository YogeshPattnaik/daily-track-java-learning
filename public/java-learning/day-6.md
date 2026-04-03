# ☕ Day 6 — Deep Dive: Streams & Lambda Expressions

> **Week:** 1 of 4 | **Phase:** Java Core
> **Date:** April 8, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Master Java Streams and Lambdas completely. This is the **most important day** in Week 1 because Streams are everywhere in Spring Boot — in repositories, service layers, data transformations, and more.

---

## 🌅 Morning Block — Lambda Expressions (1.5 hrs)

### What is a Lambda?
A lambda is an anonymous function — identical to JavaScript arrow functions.

```javascript
// JavaScript arrow function
const add = (a, b) => a + b;
const greet = name => `Hello, ${name}`;
const printAll = list => list.forEach(item => console.log(item));
```

```java
// Java Lambda — same concept!
// (parameters) -> { body }
// (parameters) -> expression (if single expression, no braces/return needed)

// No params
Runnable r = () -> System.out.println("Hello!");

// One param (parens optional)
Consumer<String> greet = name -> System.out.println("Hello, " + name);

// Multiple params
BinaryOperator<Integer> add = (a, b) -> a + b;

// Multi-line body
Comparator<String> compare = (a, b) -> {
    int result = a.compareToIgnoreCase(b);
    return result;
};
```

---

### Functional Interfaces

A functional interface has exactly ONE abstract method. Lambda implements it:

```java
// Built-in functional interfaces
// Predicate<T>    — takes T, returns boolean (for filtering)
// Function<T, R>  — takes T, returns R (for mapping)
// Consumer<T>     — takes T, returns nothing (for forEach)
// Supplier<T>     — takes nothing, returns T
// BiFunction<T,U,R> — takes T and U, returns R
// Comparator<T>   — takes two T, returns int (for sorting)

import java.util.function.*;

Predicate<Integer> isEven = n -> n % 2 == 0;
System.out.println(isEven.test(4));  // true
System.out.println(isEven.test(5));  // false

Function<String, Integer> strLen = s -> s.length();
System.out.println(strLen.apply("Hello")); // 5

Consumer<String> printer = s -> System.out.println(">> " + s);
printer.accept("Java Streams");

Supplier<String> greeter = () -> "Hello, World!";
System.out.println(greeter.get());

BiFunction<Integer, Integer, Integer> multiply = (a, b) -> a * b;
System.out.println(multiply.apply(3, 4)); // 12
```

---

### Method References (Shorthand for Lambdas)

```java
// Lambda               vs     Method Reference
list.forEach(s -> System.out.println(s));
list.forEach(System.out::println);  // same!

// Static method reference
Function<String, Integer> parse = s -> Integer.parseInt(s);
Function<String, Integer> parse2 = Integer::parseInt; // same!

// Instance method reference
List<String> names = List.of("Alice", "Bob", "Carol");
names.stream()
    .map(String::toUpperCase)  // same as s -> s.toUpperCase()
    .forEach(System.out::println);

// Constructor reference
Supplier<ArrayList<String>> listFactory = ArrayList::new;
ArrayList<String> newList = listFactory.get();
```

---

## 💻 Main Block — Complete Stream Operations

### 1. Filter, Map, Collect (45 min)

```java
import java.util.*;
import java.util.stream.*;

public class StreamBasics {
    public static void main(String[] args) {
        List<String> names = Arrays.asList("Alice", "Bob", "Charlie", "Diana", "Eve", "Frank");

        // filter + collect
        List<String> longNames = names.stream()
            .filter(name -> name.length() > 4)
            .collect(Collectors.toList()); // [Alice, Charlie, Diana, Frank]

        // map + collect
        List<String> upper = names.stream()
            .map(String::toUpperCase)
            .collect(Collectors.toList());

        // filter + map + sorted + collect
        List<String> result = names.stream()
            .filter(name -> name.startsWith("A") || name.startsWith("D"))
            .map(String::toLowerCase)
            .sorted()
            .collect(Collectors.toList()); // [alice, diana]

        // distinct
        List<Integer> nums = Arrays.asList(1, 2, 2, 3, 3, 3, 4);
        List<Integer> unique = nums.stream()
            .distinct()
            .collect(Collectors.toList()); // [1, 2, 3, 4]

        // limit + skip (pagination!)
        List<String> page1 = names.stream()
            .skip(0)
            .limit(3)
            .collect(Collectors.toList()); // first 3

        List<String> page2 = names.stream()
            .skip(3)
            .limit(3)
            .collect(Collectors.toList()); // next 3
    }
}
```

---

### 2. Reduce & Aggregate (30 min)

```java
List<Integer> numbers = Arrays.asList(1, 2, 3, 4, 5, 6, 7, 8, 9, 10);

// Sum
int sum = numbers.stream()
    .reduce(0, Integer::sum); // 55

// Or using IntStream
int sum2 = numbers.stream()
    .mapToInt(Integer::intValue)
    .sum(); // 55

// Product
int product = numbers.stream()
    .reduce(1, (a, b) -> a * b); // 3628800

// Average
OptionalDouble avg = numbers.stream()
    .mapToInt(Integer::intValue)
    .average(); // 5.5
avg.ifPresent(a -> System.out.println("Avg: " + a));

// Max / Min
Optional<Integer> max = numbers.stream().max(Integer::compare); // 10

// String joining
List<String> words = List.of("Java", "Spring", "Boot");
String joined = words.stream()
    .collect(Collectors.joining(", ", "[", "]")); // [Java, Spring, Boot]

// Sum of object field
List<Product> products = getProducts();
double totalValue = products.stream()
    .mapToDouble(p -> p.getPrice() * p.getStock())
    .sum();
```

---

### 3. Grouping & Partitioning (1 hr — VERY IMPORTANT)

This is heavily used in Spring Boot service layers!

```java
import java.util.*;
import java.util.stream.*;

public class GroupingDemo {
    public static void main(String[] args) {
        List<User> users = Arrays.asList(
            new User(1, "Alice", "alice@mail.com", "ADMIN"),
            new User(2, "Bob", "bob@mail.com", "USER"),
            new User(3, "Carol", "carol@mail.com", "ADMIN"),
            new User(4, "Dave", "dave@mail.com", "USER"),
            new User(5, "Eve", "eve@mail.com", "MANAGER")
        );

        // Group by role
        Map<String, List<User>> byRole = users.stream()
            .collect(Collectors.groupingBy(User::getRole));
        // {ADMIN=[Alice, Carol], USER=[Bob, Dave], MANAGER=[Eve]}

        // Count by role
        Map<String, Long> countByRole = users.stream()
            .collect(Collectors.groupingBy(User::getRole, Collectors.counting()));
        // {ADMIN=2, USER=2, MANAGER=1}

        // Group into names only
        Map<String, List<String>> namesByRole = users.stream()
            .collect(Collectors.groupingBy(
                User::getRole,
                Collectors.mapping(User::getName, Collectors.toList())
            ));
        // {ADMIN=[Alice, Carol], USER=[Bob, Dave], MANAGER=[Eve]}

        // Partition into two groups (pass/fail)
        Map<Boolean, List<User>> partitioned = users.stream()
            .collect(Collectors.partitioningBy(u -> u.getRole().equals("ADMIN")));
        List<User> admins = partitioned.get(true);
        List<User> nonAdmins = partitioned.get(false);

        // Statistics
        IntSummaryStatistics stats = users.stream()
            .collect(Collectors.summarizingInt(User::getId));
        System.out.println("Count: " + stats.getCount());
        System.out.println("Sum: " + stats.getSum());
        System.out.println("Min: " + stats.getMin());
        System.out.println("Max: " + stats.getMax());
        System.out.println("Avg: " + stats.getAverage());
    }
}
```

---

### 4. FlatMap (30 min)

Used when you have a list of lists and want to flatten it:

```javascript
// JS equivalent
const nested = [[1, 2], [3, 4], [5, 6]];
const flat = nested.flatMap(arr => arr); // [1, 2, 3, 4, 5, 6]
```

```java
// Java flatMap
List<List<Integer>> nested = Arrays.asList(
    Arrays.asList(1, 2, 3),
    Arrays.asList(4, 5, 6),
    Arrays.asList(7, 8, 9)
);

List<Integer> flat = nested.stream()
    .flatMap(Collection::stream)
    .collect(Collectors.toList()); // [1, 2, 3, 4, 5, 6, 7, 8, 9]

// Real-world: Get all tags from all posts
List<BlogPost> posts = getPosts();
List<String> allTags = posts.stream()
    .flatMap(post -> post.getTags().stream())
    .distinct()
    .sorted()
    .collect(Collectors.toList());
```

---

### 5. Optional (30 min)

Like JavaScript's null-safe patterns, but built-in:

```java
// Bad pattern (NullPointerException waiting to happen)
User user = findUser(id);
String name = user.getName(); // NPE if user is null!

// Optional — express "might be null" explicitly
Optional<User> optUser = findUser(id); // might return empty

// Handle safely
optUser.ifPresent(u -> System.out.println("Found: " + u.getName()));

String name = optUser.map(User::getName).orElse("Unknown");
User user = optUser.orElseThrow(() -> new RuntimeException("Not found"));

// Chain operations safely
String upperName = optUser
    .filter(u -> u.getRole().equals("ADMIN"))
    .map(User::getName)
    .map(String::toUpperCase)
    .orElse("NO ADMIN");

// Creating Optional
Optional<String> present = Optional.of("Hello");
Optional<String> empty = Optional.empty();
Optional<String> nullable = Optional.ofNullable(null); // empty if null
```

---

## 🏗️ Practice Project — E-Commerce Analytics (1.5 hrs)

Build a comprehensive analytics system using Streams:

```java
import java.util.*;
import java.util.stream.*;

public class Order {
    private int id;
    private String customerId;
    private String category;
    private double amount;
    private String status; // PENDING, COMPLETED, CANCELLED

    public Order(int id, String customerId, String category, double amount, String status) {
        this.id = id;
        this.customerId = customerId;
        this.category = category;
        this.amount = amount;
        this.status = status;
    }

    public int getId() { return id; }
    public String getCustomerId() { return customerId; }
    public String getCategory() { return category; }
    public double getAmount() { return amount; }
    public String getStatus() { return status; }
}

public class ECommerceAnalytics {
    private List<Order> orders;

    public ECommerceAnalytics(List<Order> orders) {
        this.orders = orders;
    }

    // 1. Total revenue from completed orders
    public double getTotalRevenue() {
        return orders.stream()
            .filter(o -> o.getStatus().equals("COMPLETED"))
            .mapToDouble(Order::getAmount)
            .sum();
    }

    // 2. Revenue by category
    public Map<String, Double> getRevenueByCategory() {
        return orders.stream()
            .filter(o -> o.getStatus().equals("COMPLETED"))
            .collect(Collectors.groupingBy(
                Order::getCategory,
                Collectors.summingDouble(Order::getAmount)
            ));
    }

    // 3. Top 5 customers by total spend
    public List<String> getTopCustomers(int limit) {
        return orders.stream()
            .filter(o -> o.getStatus().equals("COMPLETED"))
            .collect(Collectors.groupingBy(
                Order::getCustomerId,
                Collectors.summingDouble(Order::getAmount)
            ))
            .entrySet().stream()
            .sorted(Map.Entry.<String, Double>comparingByValue().reversed())
            .limit(limit)
            .map(Map.Entry::getKey)
            .collect(Collectors.toList());
    }

    // 4. Order count by status
    public Map<String, Long> getOrderCountByStatus() {
        return orders.stream()
            .collect(Collectors.groupingBy(Order::getStatus, Collectors.counting()));
    }

    // 5. Average order value
    public double getAverageOrderValue() {
        return orders.stream()
            .filter(o -> o.getStatus().equals("COMPLETED"))
            .mapToDouble(Order::getAmount)
            .average()
            .orElse(0.0);
    }

    // 6. High-value orders (> threshold)
    public List<Order> getHighValueOrders(double threshold) {
        return orders.stream()
            .filter(o -> o.getAmount() > threshold)
            .sorted(Comparator.comparing(Order::getAmount).reversed())
            .collect(Collectors.toList());
    }

    public static void main(String[] args) {
        List<Order> orders = Arrays.asList(
            new Order(1, "C001", "Electronics", 75000, "COMPLETED"),
            new Order(2, "C002", "Clothing", 1500, "COMPLETED"),
            new Order(3, "C001", "Electronics", 30000, "COMPLETED"),
            new Order(4, "C003", "Food", 500, "PENDING"),
            new Order(5, "C002", "Electronics", 5000, "CANCELLED"),
            new Order(6, "C004", "Clothing", 2500, "COMPLETED"),
            new Order(7, "C001", "Food", 800, "COMPLETED")
        );

        ECommerceAnalytics analytics = new ECommerceAnalytics(orders);

        System.out.println("Total Revenue: " + analytics.getTotalRevenue());
        System.out.println("By Category: " + analytics.getRevenueByCategory());
        System.out.println("Top Customers: " + analytics.getTopCustomers(3));
        System.out.println("By Status: " + analytics.getOrderCountByStatus());
        System.out.printf("Avg Order: %.2f%n", analytics.getAverageOrderValue());
    }
}
```

---

### Streams Cheat Sheet

```java
// CREATION
stream()              // from collection
Stream.of(1, 2, 3)   // from values
IntStream.range(1, 10) // 1 to 9
Arrays.stream(arr)   // from array

// INTERMEDIATE (returns stream)
filter(predicate)    // keep matching
map(function)        // transform each
flatMap(function)    // flatten nested
sorted()             // natural order
sorted(comparator)   // custom order
distinct()           // remove duplicates
limit(n)             // take first n
skip(n)              // skip first n
peek(consumer)       // debug (side-effect)

// TERMINAL (returns result)
collect(collector)   // gather into collection
forEach(consumer)    // iterate
count()              // count elements
findFirst()          // first Optional
findAny()            // any Optional
anyMatch(pred)       // boolean
allMatch(pred)       // boolean
noneMatch(pred)      // boolean
min(comparator)      // Optional min
max(comparator)      // Optional max
reduce(identity, op) // fold into single value
toArray()            // convert to array
```

---

## ✅ Day 6 Checklist

- [ ] Understand lambda syntax
- [ ] Know all Functional Interfaces (Predicate, Function, Consumer, Supplier)
- [ ] Know method references (Class::method)
- [ ] Used filter, map, collect
- [ ] Used reduce for aggregation
- [ ] Used groupingBy and partitioningBy
- [ ] Used flatMap for nested lists
- [ ] Used Optional properly
- [ ] Built E-Commerce Analytics project
- [ ] Pushed code to GitHub

---

## 🔮 Tomorrow: Day 7
**Topic:** Revision Day + Build User Management CLI App
Light day! Consolidate everything learned this week.
