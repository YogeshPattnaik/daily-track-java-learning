# ☕ Day 3 — OOP: Inheritance, Polymorphism, Abstraction & Interfaces

> **Week:** 1 of 4 | **Phase:** Java Core
> **Date:** April 5, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Understand how Java extends behavior through inheritance and interfaces. By end of day, you'll have a complete class hierarchy for a user management system.

---

## ⏱️ Time Schedule

| Block | Duration | Task |
|-------|----------|------|
| Morning | 1.5 hrs | Inheritance + abstract classes theory |
| Main Block | 3.5 hrs | Build class hierarchies + interfaces |
| Evening | 30 min | Revision + push code |

---

## 🌅 Morning Block — Inheritance & Polymorphism

### Inheritance

```javascript
// JavaScript class inheritance
class Animal {
    constructor(name) {
        this.name = name;
    }
    speak() {
        return `${this.name} makes a sound`;
    }
}

class Dog extends Animal {
    speak() {
        return `${this.name} barks`;
    }
}
```

```java
// Java — extends keyword, same concept
public class Animal {
    protected String name;
    protected int age;

    public Animal(String name, int age) {
        this.name = name;
        this.age = age;
    }

    public String speak() {
        return name + " makes a sound";
    }

    public void eat() {
        System.out.println(name + " is eating");
    }

    @Override
    public String toString() {
        return "Animal{name='" + name + "', age=" + age + "}";
    }
}

public class Dog extends Animal {
    private String breed;

    public Dog(String name, int age, String breed) {
        super(name, age); // calls parent constructor
        this.breed = breed;
    }

    @Override
    public String speak() {
        return name + " barks: Woof!"; // overrides parent
    }

    public void fetch() {
        System.out.println(name + " is fetching the ball!");
    }

    @Override
    public String toString() {
        return "Dog{name='" + name + "', breed='" + breed + "'}";
    }
}
```

**Key rules:**
- `extends` = inherit from parent
- `super()` = call parent constructor (must be FIRST line)
- `super.methodName()` = call parent's method
- `@Override` = mark that you're overriding
- `protected` = accessible in child classes (unlike `private`)

---

### Polymorphism

```java
Animal myAnimal = new Dog("Rex", 3, "German Shepherd");
System.out.println(myAnimal.speak()); // Dog's version: "Rex barks: Woof!"

// You can hold different types in same array
Animal[] animals = {
    new Dog("Rex", 3, "GSD"),
    new Cat("Whiskers", 2),
    new Dog("Buddy", 5, "Labrador")
};

for (Animal a : animals) {
    System.out.println(a.speak()); // Each calls their OWN speak()
}
```

> This is **polymorphism** — same method call, different behavior based on actual type.

---

### `instanceof` Check

```java
Animal a = new Dog("Rex", 3, "GSD");

if (a instanceof Dog) {
    Dog d = (Dog) a; // downcast
    d.fetch();        // now can call Dog-specific methods
}

// Modern Java (14+) pattern matching
if (a instanceof Dog d) {
    d.fetch(); // cleaner!
}
```

---

### Abstract Classes

An abstract class is like a **template** — it defines what subclasses MUST implement:

```java
public abstract class Shape {
    protected String color;

    public Shape(String color) {
        this.color = color;
    }

    // Abstract method — no body, MUST be overridden
    public abstract double calculateArea();
    public abstract double calculatePerimeter();

    // Concrete method — has body, can be inherited as-is
    public void displayInfo() {
        System.out.println("Shape: " + getClass().getSimpleName() 
                         + " | Color: " + color 
                         + " | Area: " + calculateArea());
    }
}

public class Circle extends Shape {
    private double radius;

    public Circle(String color, double radius) {
        super(color);
        this.radius = radius;
    }

    @Override
    public double calculateArea() {
        return Math.PI * radius * radius;
    }

    @Override
    public double calculatePerimeter() {
        return 2 * Math.PI * radius;
    }
}

public class Rectangle extends Shape {
    private double width;
    private double height;

    public Rectangle(String color, double width, double height) {
        super(color);
        this.width = width;
        this.height = height;
    }

    @Override
    public double calculateArea() {
        return width * height;
    }

    @Override
    public double calculatePerimeter() {
        return 2 * (width + height);
    }
}
```

---

### Interfaces

Interfaces are **contracts** — they define what a class CAN DO:

```javascript
// TypeScript interface (similar concept!)
interface Printable {
    print(): void;
    getDetails(): string;
}

class Invoice implements Printable {
    print() { console.log("Printing invoice..."); }
    getDetails() { return "Invoice details"; }
}
```

```java
// Java interface
public interface Printable {
    void print();           // implicitly public abstract
    String getDetails();
}

public interface Saveable {
    void save();
    void delete();
}

// A class can implement MULTIPLE interfaces (unlike extends — only one parent)
public class Invoice implements Printable, Saveable {
    private int id;
    private double amount;

    public Invoice(int id, double amount) {
        this.id = id;
        this.amount = amount;
    }

    @Override
    public void print() {
        System.out.println("Invoice #" + id + " | Amount: " + amount);
    }

    @Override
    public String getDetails() {
        return "Invoice{id=" + id + ", amount=" + amount + "}";
    }

    @Override
    public void save() {
        System.out.println("Saving invoice #" + id + " to database...");
    }

    @Override
    public void delete() {
        System.out.println("Deleting invoice #" + id + "...");
    }
}
```

---

## 💻 Main Block — Build Class Hierarchies

### 1. User Role Hierarchy (1 hr)

This mirrors what you'd build in a React app's auth system!

```java
// Base User
public abstract class BaseUser {
    protected int id;
    protected String name;
    protected String email;
    protected String role;

    public BaseUser(int id, String name, String email, String role) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role;
    }

    // Abstract — each user type defines own permissions
    public abstract boolean canDelete();
    public abstract boolean canCreate();
    public abstract String getDashboard();

    // Shared behavior
    public void login() {
        System.out.println(name + " (" + role + ") logged in successfully.");
    }

    public void logout() {
        System.out.println(name + " logged out.");
    }

    public String getProfile() {
        return "ID: " + id + " | Name: " + name + " | Role: " + role;
    }

    @Override
    public String toString() {
        return getProfile();
    }
}

// Admin user
public class AdminUser extends BaseUser {
    private String department;

    public AdminUser(int id, String name, String email, String department) {
        super(id, name, email, "ADMIN");
        this.department = department;
    }

    @Override
    public boolean canDelete() { return true; }

    @Override
    public boolean canCreate() { return true; }

    @Override
    public String getDashboard() { return "/admin/dashboard"; }

    public void manageUsers() {
        System.out.println("Admin " + name + " is managing users...");
    }
}

// Regular user
public class RegularUser extends BaseUser {
    private String subscription;

    public RegularUser(int id, String name, String email, String subscription) {
        super(id, name, email, "USER");
        this.subscription = subscription;
    }

    @Override
    public boolean canDelete() { return false; }

    @Override
    public boolean canCreate() { return subscription.equals("PREMIUM"); }

    @Override
    public String getDashboard() { return "/user/dashboard"; }

    public String getSubscription() { return subscription; }
}

// Guest user
public class GuestUser extends BaseUser {
    public GuestUser() {
        super(0, "Guest", "guest@example.com", "GUEST");
    }

    @Override
    public boolean canDelete() { return false; }

    @Override
    public boolean canCreate() { return false; }

    @Override
    public String getDashboard() { return "/login"; }
}
```

**Test the hierarchy:**
```java
public class Main {
    public static void main(String[] args) {
        BaseUser[] users = {
            new AdminUser(1, "Alice", "alice@example.com", "Engineering"),
            new RegularUser(2, "Bob", "bob@example.com", "PREMIUM"),
            new GuestUser()
        };

        for (BaseUser user : users) {
            user.login();
            System.out.println("Dashboard: " + user.getDashboard());
            System.out.println("Can Create: " + user.canCreate());
            System.out.println("Can Delete: " + user.canDelete());
            System.out.println("---");
        }
    }
}
```

---

### 2. Payment System with Interface (1 hr)

```java
public interface PaymentProcessor {
    boolean processPayment(double amount);
    void refund(double amount);
    String getPaymentType();
}

public interface Validatable {
    boolean validate();
    String getValidationError();
}

public class CreditCard implements PaymentProcessor, Validatable {
    private String cardNumber;
    private String holderName;
    private String expiryDate;
    private double creditLimit;

    public CreditCard(String cardNumber, String holderName, String expiryDate, double creditLimit) {
        this.cardNumber = cardNumber;
        this.holderName = holderName;
        this.expiryDate = expiryDate;
        this.creditLimit = creditLimit;
    }

    @Override
    public boolean processPayment(double amount) {
        if (!validate()) {
            System.out.println("Card validation failed: " + getValidationError());
            return false;
        }
        if (amount > creditLimit) {
            System.out.println("Insufficient credit limit");
            return false;
        }
        creditLimit -= amount;
        System.out.println("Credit card payment of " + amount + " processed.");
        return true;
    }

    @Override
    public void refund(double amount) {
        creditLimit += amount;
        System.out.println("Refund of " + amount + " added to card.");
    }

    @Override
    public String getPaymentType() { return "CREDIT_CARD"; }

    @Override
    public boolean validate() {
        return cardNumber.length() == 16 && creditLimit > 0;
    }

    @Override
    public String getValidationError() {
        if (cardNumber.length() != 16) return "Invalid card number";
        if (creditLimit <= 0) return "No credit available";
        return "Valid";
    }
}

public class UPI implements PaymentProcessor, Validatable {
    private String upiId;
    private double walletBalance;

    public UPI(String upiId, double walletBalance) {
        this.upiId = upiId;
        this.walletBalance = walletBalance;
    }

    @Override
    public boolean processPayment(double amount) {
        if (!validate()) {
            System.out.println("UPI validation failed");
            return false;
        }
        if (amount > walletBalance) {
            System.out.println("Insufficient UPI balance");
            return false;
        }
        walletBalance -= amount;
        System.out.println("UPI payment of " + amount + " via " + upiId + " successful.");
        return true;
    }

    @Override
    public void refund(double amount) {
        walletBalance += amount;
        System.out.println("Refund of " + amount + " to UPI wallet.");
    }

    @Override
    public String getPaymentType() { return "UPI"; }

    @Override
    public boolean validate() {
        return upiId.contains("@") && walletBalance >= 0;
    }

    @Override
    public String getValidationError() {
        return upiId.contains("@") ? "Valid" : "Invalid UPI ID";
    }
}
```

**Test payment polymorphism:**
```java
public class PaymentService {
    public static void processOrder(PaymentProcessor processor, double amount) {
        System.out.println("Processing " + processor.getPaymentType() + " payment...");
        boolean success = processor.processPayment(amount);
        System.out.println("Payment " + (success ? "SUCCESS" : "FAILED"));
    }

    public static void main(String[] args) {
        PaymentProcessor cc = new CreditCard("1234567890123456", "Alice", "12/26", 50000.0);
        PaymentProcessor upi = new UPI("alice@paytm", 10000.0);

        processOrder(cc, 15000.0);
        processOrder(upi, 2500.0);
    }
}
```

---

### 3. Shapes Area Calculator (45 min)

Build a full shape calculator using abstract class:

```java
public abstract class Shape {
    protected String color;
    protected static int totalShapes = 0;

    public Shape(String color) {
        this.color = color;
        totalShapes++;
    }

    public abstract double calculateArea();
    public abstract double calculatePerimeter();

    public void describe() {
        System.out.printf("%s [%s] - Area: %.2f, Perimeter: %.2f%n",
            getClass().getSimpleName(), color, calculateArea(), calculatePerimeter());
    }

    public static int getTotalShapes() { return totalShapes; }
}
```

Create `Circle`, `Rectangle`, `Triangle` classes extending `Shape`.

Test:
```java
Shape[] shapes = {
    new Circle("Red", 7.0),
    new Rectangle("Blue", 5.0, 8.0),
    new Triangle("Green", 3.0, 4.0, 5.0, 6.0)
};

for (Shape s : shapes) {
    s.describe();
}
System.out.println("Total shapes created: " + Shape.getTotalShapes());
```

---

## 🌙 Evening Block (30 min) — Revision

### Key Concepts:

| Concept | Description | When to use |
|---------|-------------|-------------|
| `extends` | Inherit from one parent | "IS-A" relationship |
| `implements` | Fulfill a contract | "CAN-DO" capability |
| `abstract class` | Partial implementation | Shared base + forced overrides |
| `interface` | Pure contract | Multiple capabilities |
| `@Override` | Declares method override | Always use with overrides |
| `super()` | Call parent constructor | First line in child constructor |

### Abstract vs Interface:

| | Abstract Class | Interface |
|--|----------------|-----------|
| Multiple inheritance | ❌ One only | ✅ Multiple |
| Constructor | ✅ Yes | ❌ No |
| Fields | ✅ Yes | Only constants |
| Concrete methods | ✅ Yes | ✅ (default methods in Java 8+) |
| Use when | Shared base behavior | Shared capabilities/contracts |

---

## ✅ Day 3 Checklist

- [ ] Understand `extends` and inheritance
- [ ] Understand `@Override` and method overriding
- [ ] Understand polymorphism (same method, different behavior)
- [ ] Understand `abstract` classes
- [ ] Understand `interface` and multiple implementation
- [ ] Built User role hierarchy (Admin, Regular, Guest)
- [ ] Built Payment system with interfaces
- [ ] Built Shape calculator with abstract class
- [ ] Pushed code to GitHub

---

## 🔮 Tomorrow: Day 4
**Topic:** Collections — List, Set, Map (the Java equivalent of JS Arrays and Objects)
