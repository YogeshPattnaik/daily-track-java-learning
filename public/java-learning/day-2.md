# ☕ Day 2 — OOP: Classes, Objects & Constructors

> **Week:** 1 of 4 | **Phase:** Java Core
> **Date:** April 4, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Understand how Java models real-world things using classes and objects. By end of day, you'll have created `User`, `Product`, and `BankAccount` classes with constructors, getters, setters, and methods.

---

## ⏱️ Time Schedule

| Block | Duration | Task |
|-------|----------|------|
| Morning | 1.5 hrs | Classes, objects, constructors theory |
| Main Block | 3.5 hrs | Practice building classes |
| Evening | 30 min | Revision + push code |

---

## 🌅 Morning Block — OOP Theory

### What is a Class?

Think of a class like a **blueprint** for a React component's data shape — it defines what properties an object has and what it can do.

```javascript
// In React/JS, you might have a data shape like:
const user = {
    id: 1,
    name: "John",
    email: "john@example.com",
    role: "admin"
};

// A class function/constructor in JS:
class User {
    constructor(id, name, email, role) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role;
    }
}
```

```java
// Java equivalent — more structured and strict
public class User {
    // Fields (like properties)
    private int id;
    private String name;
    private String email;
    private String role;

    // Constructor
    public User(int id, String name, String email, String role) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role;
    }

    // Getters and Setters
    public int getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getRole() { return role; }

    public void setName(String name) { this.name = name; }
    public void setEmail(String email) { this.email = email; }
    public void setRole(String role) { this.role = role; }
}
```

---

### Access Modifiers (Very Important)

| Modifier | Accessible From |
|----------|-----------------|
| `public` | Everywhere |
| `private` | Only within the same class |
| `protected` | Same class + subclasses |
| (default/no modifier) | Same package only |

> **Rule of Thumb:** Always make fields `private`, methods `public`. This is **encapsulation**.

---

### `this` Keyword

Same as JavaScript! Refers to the current object instance:
```java
public class User {
    private String name;

    public User(String name) {
        this.name = name; // 'this.name' = field, 'name' = parameter
    }
}
```

---

### Constructors

```java
public class User {
    private String name;
    private int age;

    // Default constructor (no arguments)
    public User() {
        this.name = "Unknown";
        this.age = 0;
    }

    // Parameterized constructor
    public User(String name, int age) {
        this.name = name;
        this.age = age;
    }

    // Constructor chaining with 'this()'
    public User(String name) {
        this(name, 18); // calls the 2-param constructor
    }
}
```

**Creating objects:**
```java
User user1 = new User();                    // default constructor
User user2 = new User("Alice", 25);         // parameterized
User user3 = new User("Bob");               // single arg

System.out.println(user2.getName()); // Alice
```

---

## 💻 Main Block — Build These Classes

### 1. User Class (45 min)

```java
public class User {
    private int id;
    private String name;
    private String email;
    private String password;
    private String role;
    private boolean isActive;

    // Constructor
    public User(int id, String name, String email, String password, String role) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.password = password;
        this.role = role;
        this.isActive = true; // default value
    }

    // Getters
    public int getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getRole() { return role; }
    public boolean isActive() { return isActive; }

    // Setters
    public void setName(String name) { this.name = name; }
    public void setEmail(String email) { this.email = email; }
    public void setRole(String role) { this.role = role; }
    public void setActive(boolean active) { this.isActive = active; }

    // Business methods
    public void deactivate() {
        this.isActive = false;
        System.out.println(name + " has been deactivated.");
    }

    public boolean hasRole(String role) {
        return this.role.equalsIgnoreCase(role);
    }

    // toString — like .toString() override in JS
    @Override
    public String toString() {
        return "User{id=" + id + ", name='" + name + "', email='" + email 
               + "', role='" + role + "', active=" + isActive + "}";
    }
}
```

**Test it:**
```java
public class Main {
    public static void main(String[] args) {
        User user = new User(1, "Alice", "alice@example.com", "pass123", "ADMIN");
        System.out.println(user);
        System.out.println("Is Admin: " + user.hasRole("admin"));
        user.deactivate();
        System.out.println("Active: " + user.isActive());
    }
}
```

---

### 2. Product Class (45 min)

```java
public class Product {
    private int id;
    private String name;
    private String description;
    private double price;
    private int stock;
    private String category;

    public Product(int id, String name, double price, int stock, String category) {
        this.id = id;
        this.name = name;
        this.price = price;
        this.stock = stock;
        this.category = category;
        this.description = "";
    }

    // Getters
    public int getId() { return id; }
    public String getName() { return name; }
    public double getPrice() { return price; }
    public int getStock() { return stock; }
    public String getCategory() { return category; }
    public String getDescription() { return description; }

    // Setters
    public void setPrice(double price) {
        if (price < 0) throw new IllegalArgumentException("Price cannot be negative");
        this.price = price;
    }
    public void setDescription(String description) { this.description = description; }

    // Business Methods
    public boolean isInStock() {
        return stock > 0;
    }

    public void addStock(int quantity) {
        if (quantity > 0) {
            this.stock += quantity;
            System.out.println("Added " + quantity + " units. New stock: " + this.stock);
        }
    }

    public boolean sell(int quantity) {
        if (stock >= quantity) {
            stock -= quantity;
            System.out.println("Sold " + quantity + " units of " + name);
            return true;
        }
        System.out.println("Insufficient stock for " + name);
        return false;
    }

    public double getTotalValue() {
        return price * stock;
    }

    @Override
    public String toString() {
        return "Product{id=" + id + ", name='" + name + "', price=" + price 
               + ", stock=" + stock + ", category='" + category + "'}";
    }
}
```

**Test it:**
```java
public class Main {
    public static void main(String[] args) {
        Product p = new Product(101, "Laptop", 75000.0, 10, "Electronics");
        System.out.println(p);
        System.out.println("In Stock: " + p.isInStock());
        p.sell(3);
        p.addStock(5);
        System.out.println("Total Value: " + p.getTotalValue());
    }
}
```

---

### 3. BankAccount Class (45 min)

```java
public class BankAccount {
    private String accountNumber;
    private String ownerName;
    private double balance;
    private String accountType; // SAVINGS or CURRENT

    public BankAccount(String accountNumber, String ownerName, double initialBalance, String accountType) {
        this.accountNumber = accountNumber;
        this.ownerName = ownerName;
        this.balance = initialBalance;
        this.accountType = accountType;
    }

    public String getAccountNumber() { return accountNumber; }
    public String getOwnerName() { return ownerName; }
    public double getBalance() { return balance; }
    public String getAccountType() { return accountType; }

    public void deposit(double amount) {
        if (amount <= 0) {
            System.out.println("Invalid deposit amount.");
            return;
        }
        balance += amount;
        System.out.println("Deposited: " + amount + " | New Balance: " + balance);
    }

    public boolean withdraw(double amount) {
        if (amount <= 0) {
            System.out.println("Invalid withdrawal amount.");
            return false;
        }
        if (amount > balance) {
            System.out.println("Insufficient balance.");
            return false;
        }
        balance -= amount;
        System.out.println("Withdrawn: " + amount + " | Remaining: " + balance);
        return true;
    }

    public void transfer(BankAccount target, double amount) {
        if (this.withdraw(amount)) {
            target.deposit(amount);
            System.out.println("Transfer successful to " + target.getOwnerName());
        } else {
            System.out.println("Transfer failed.");
        }
    }

    @Override
    public String toString() {
        return "Account[" + accountNumber + "] Owner: " + ownerName 
               + " | Balance: " + balance + " | Type: " + accountType;
    }
}
```

**Test it:**
```java
public class Main {
    public static void main(String[] args) {
        BankAccount acc1 = new BankAccount("ACC001", "Alice", 10000.0, "SAVINGS");
        BankAccount acc2 = new BankAccount("ACC002", "Bob", 5000.0, "CURRENT");

        acc1.deposit(2000);
        acc1.withdraw(3000);
        acc1.transfer(acc2, 1500);

        System.out.println(acc1);
        System.out.println(acc2);
    }
}
```

---

### 4. Static Members (30 min)

Static methods/fields belong to the **class**, not to an object instance:

```javascript
// Like static methods in JS classes
class MathHelper {
    static add(a, b) { return a + b; }
}
MathHelper.add(2, 3);
```

```java
// Same concept in Java
public class MathHelper {
    public static final double PI = 3.14159;
    private static int instanceCount = 0;

    public static double circleArea(double radius) {
        return PI * radius * radius;
    }

    public MathHelper() {
        instanceCount++; // track how many objects created
    }

    public static int getInstanceCount() {
        return instanceCount;
    }
}

// Usage — no object needed!
double area = MathHelper.circleArea(5.0);
System.out.println("Count: " + MathHelper.getInstanceCount());
```

---

### 5. Building Mini App — Student Report Card (45 min)

```java
public class Student {
    private int id;
    private String name;
    private int[] marks; // marks for 5 subjects

    public Student(int id, String name, int[] marks) {
        this.id = id;
        this.name = name;
        this.marks = marks;
    }

    public double calculateAverage() {
        int sum = 0;
        for (int mark : marks) {
            sum += mark;
        }
        return (double) sum / marks.length;
    }

    public String getGrade() {
        double avg = calculateAverage();
        if (avg >= 90) return "A+";
        else if (avg >= 80) return "A";
        else if (avg >= 70) return "B";
        else if (avg >= 60) return "C";
        else return "F";
    }

    public int getHighestMark() {
        int max = marks[0];
        for (int m : marks) {
            if (m > max) max = m;
        }
        return max;
    }

    @Override
    public String toString() {
        return "Student: " + name + " | Avg: " + calculateAverage() 
               + " | Grade: " + getGrade();
    }
}

// Main class
public class Main {
    public static void main(String[] args) {
        int[] marks1 = {85, 90, 78, 92, 88};
        int[] marks2 = {55, 60, 70, 65, 58};

        Student s1 = new Student(1, "Alice", marks1);
        Student s2 = new Student(2, "Bob", marks2);

        System.out.println(s1);
        System.out.println(s2);
        System.out.println("Alice's highest: " + s1.getHighestMark());
    }
}
```

---

## 🌙 Evening Block (30 min) — Revision

### Key Concepts Recap:
1. **Class** = blueprint; **Object** = instance of that blueprint
2. **Constructor** = called when `new` keyword is used
3. **Encapsulation** = private fields + public getters/setters
4. **`this`** = reference to current object
5. **`static`** = belongs to class, not object
6. **`@Override`** = tells compiler you're overriding a parent method
7. **`toString()`** = how object prints itself (like `.toString()` in JS)

### Mental Model:
```
Class   = React component definition
Object  = React component instance (mounted)
Fields  = component state/props
Methods = event handlers + computed values
```

---

## 📁 GitHub Push

```
week1/
└── day2/
    ├── User.java
    ├── Product.java
    ├── BankAccount.java
    ├── Student.java
    └── Main.java
```

---

## ✅ Day 2 Checklist

- [ ] Understand what a class and object is
- [ ] Created User class with constructor, getters, setters
- [ ] Created Product class with business methods
- [ ] Created BankAccount class with transfer logic
- [ ] Understand `private` vs `public`
- [ ] Understand `static` methods/fields
- [ ] Understand `toString()` override
- [ ] Built Student report card app
- [ ] Pushed code to GitHub

---

## 🔮 Tomorrow: Day 3
**Topic:** Inheritance, Polymorphism, Abstraction, Interfaces
You'll extend the `User` class to `AdminUser`, `CustomerUser` — same pattern you've seen in TypeScript!
