# ☕ Day 1 — Java Setup + Syntax Basics

> **Week:** 1 of 4 | **Phase:** Java Core
> **Date:** April 3, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Get your Java environment running and feel comfortable with basic Java syntax. By end of day, you should be able to write simple Java programs without struggling with syntax.

---

## ⏱️ Time Schedule

| Block | Duration | Task |
|-------|----------|------|
| Morning | 1.5 hrs | Install JDK + IntelliJ + Hello World |
| Main Block | 3.5 hrs | Variables, types, loops, methods, practice programs |
| Evening | 30 min | Revision + notes + push to GitHub |

---

## 📦 Morning Block (1.5 hrs) — Environment Setup

### Step 1: Install JDK 17+
1. Go to: https://adoptium.net
2. Download **Temurin JDK 17** (LTS)
3. Install it — use default settings
4. Verify in terminal:
```bash
java -version
javac -version
```
You should see `openjdk version "17.x.x"`.

### Step 2: Install IntelliJ IDEA
1. Go to: https://www.jetbrains.com/idea/download
2. Download **Community Edition** (it's free)
3. Install and open

### Step 3: Create Your First Project
1. Open IntelliJ → `New Project`
2. Select **Java** → SDK: `17`
3. Project name: `java-learning`
4. Create a `Main.java` file

### Step 4: Your First Java Program
```java
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, Java! I come from React world.");
    }
}
```
Run it. See output. Celebrate. 🎉

---

## 💻 Main Block (3.5 hrs) — Core Java Syntax

### 1. Variables & Data Types (45 min)

**JavaScript vs Java:**
```javascript
// JavaScript
let name = "John";
const age = 25;
let salary = 50000.50;
let isActive = true;
```

```java
// Java — types are EXPLICIT
String name = "John";       // String with capital S
int age = 25;               // whole numbers
double salary = 50000.50;   // decimals
boolean isActive = true;    // same!
long bigNumber = 9999999999L; // L suffix for long
float smallDecimal = 3.14f;   // f suffix for float
char grade = 'A';           // single character, single quotes
```

**Key Difference:** Java is **statically typed** — you declare the type once and it can't change.

**Constants in Java:**
```java
final int MAX_SIZE = 100; // like JS const — can't be reassigned
```

**Practice Task:**
Create a class `PersonInfo` and declare variables for:
- name (String)
- age (int)
- height (double)
- isEmployed (boolean)
- grade (char)

Print all of them.

---

### 2. Strings (30 min)

```java
String firstName = "John";
String lastName = "Doe";

// Concatenation
String fullName = firstName + " " + lastName;

// String methods (very similar to JS!)
System.out.println(fullName.length());          // 8
System.out.println(fullName.toUpperCase());     // JOHN DOE
System.out.println(fullName.toLowerCase());     // john doe
System.out.println(fullName.contains("John"));  // true
System.out.println(fullName.replace("John", "Jane")); // Jane Doe
System.out.println(fullName.substring(0, 4));   // John
System.out.println(fullName.trim());            // removes whitespace

// String comparison (IMPORTANT!)
String a = "hello";
String b = "hello";
System.out.println(a == b);         // DON'T use == for strings
System.out.println(a.equals(b));    // USE .equals() — true

// String formatting (like template literals)
String message = String.format("Name: %s, Age: %d", firstName, 25);
// OR newer way:
String message2 = "Name: " + firstName + ", Age: " + 25;
```

> **JS Dev Note:** `==` in Java checks **reference equality** for objects, not value equality. Always use `.equals()` for Strings!

---

### 3. Control Flow (45 min)

**If-Else:**
```java
int age = 20;

if (age >= 18) {
    System.out.println("Adult");
} else if (age >= 13) {
    System.out.println("Teenager");
} else {
    System.out.println("Child");
}
```

**Switch Statement:**
```java
String day = "MONDAY";

switch (day) {
    case "MONDAY":
        System.out.println("Start of work week");
        break;
    case "FRIDAY":
        System.out.println("End of work week");
        break;
    default:
        System.out.println("Midweek");
}

// Modern Switch (Java 14+) — cleaner!
String result = switch (day) {
    case "MONDAY" -> "Start of work week";
    case "FRIDAY" -> "End of work week";
    default -> "Midweek";
};
```

**Ternary Operator:**
```java
// Same as JavaScript!
String status = (age >= 18) ? "Adult" : "Minor";
```

---

### 4. Loops (45 min)

```java
// For loop — same as JS
for (int i = 0; i < 5; i++) {
    System.out.println("Count: " + i);
}

// While loop — same as JS
int count = 0;
while (count < 5) {
    System.out.println("While: " + count);
    count++;
}

// Do-while (runs at least once)
int num = 0;
do {
    System.out.println("Do-While: " + num);
    num++;
} while (num < 3);

// Enhanced for loop (like JS forEach)
int[] numbers = {1, 2, 3, 4, 5};
for (int n : numbers) {
    System.out.println(n);
}
```

---

### 5. Methods / Functions (45 min)

```javascript
// JavaScript function
function add(a, b) {
    return a + b;
}

const greet = (name) => `Hello, ${name}!`;
```

```java
// Java method — must specify return type
public static int add(int a, int b) {
    return a + b;
}

public static String greet(String name) {
    return "Hello, " + name + "!";
}

// void = no return value
public static void printMessage(String msg) {
    System.out.println(msg);
}

// Calling the method
int result = add(3, 5);       // result = 8
String greeting = greet("Yogesh"); // "Hello, Yogesh!"
printMessage("Done!");
```

**Method Overloading** (unique to Java):
```java
// Same method name, different parameters
public static int add(int a, int b) {
    return a + b;
}

public static double add(double a, double b) {
    return a + b;
}

public static int add(int a, int b, int c) {
    return a + b + c;
}
```

---

### 6. Arrays (30 min)

```java
// Declare and initialize
int[] numbers = {10, 20, 30, 40, 50};
String[] names = {"Alice", "Bob", "Charlie"};

// Access elements
System.out.println(numbers[0]); // 10

// Length
System.out.println(numbers.length); // 5 — NOTE: .length not .length()

// Loop through
for (int i = 0; i < numbers.length; i++) {
    System.out.println(numbers[i]);
}

// Enhanced for
for (int n : numbers) {
    System.out.println(n);
}

// 2D Array
int[][] matrix = {
    {1, 2, 3},
    {4, 5, 6},
    {7, 8, 9}
};
System.out.println(matrix[1][2]); // 6
```

> **JS Dev Note:** Java arrays are **fixed size**. If you need a resizable list, use `ArrayList` (covered Day 4).

---

## 🏗️ Practice Programs (Build These)

### Program 1: Simple Calculator
```java
public class Calculator {
    public static int add(int a, int b) { return a + b; }
    public static int subtract(int a, int b) { return a - b; }
    public static int multiply(int a, int b) { return a * b; }
    public static double divide(int a, int b) {
        if (b == 0) {
            System.out.println("Cannot divide by zero!");
            return 0;
        }
        return (double) a / b;
    }

    public static void main(String[] args) {
        System.out.println("Add: " + add(10, 5));         // 15
        System.out.println("Sub: " + subtract(10, 5));    // 5
        System.out.println("Mul: " + multiply(10, 5));    // 50
        System.out.println("Div: " + divide(10, 5));      // 2.0
    }
}
```

### Program 2: FizzBuzz (Classic!)
```java
public class FizzBuzz {
    public static void main(String[] args) {
        for (int i = 1; i <= 30; i++) {
            if (i % 15 == 0) {
                System.out.println("FizzBuzz");
            } else if (i % 3 == 0) {
                System.out.println("Fizz");
            } else if (i % 5 == 0) {
                System.out.println("Buzz");
            } else {
                System.out.println(i);
            }
        }
    }
}
```

### Program 3: Number Pattern
```java
// Print:
// *
// **
// ***
// ****
// *****
public class Pattern {
    public static void main(String[] args) {
        for (int i = 1; i <= 5; i++) {
            for (int j = 1; j <= i; j++) {
                System.out.print("*");
            }
            System.out.println();
        }
    }
}
```

### Program 4: Find Largest in Array
```java
public class MaxFinder {
    public static int findMax(int[] arr) {
        int max = arr[0];
        for (int num : arr) {
            if (num > max) {
                max = num;
            }
        }
        return max;
    }

    public static void main(String[] args) {
        int[] numbers = {45, 12, 78, 34, 90, 23};
        System.out.println("Largest: " + findMax(numbers)); // 90
    }
}
```

---

## 🌙 Evening Block (30 min) — Revision

### Quick Review Questions:
1. What's the difference between `int`, `long`, `double`, `float`?
2. Why do we use `.equals()` instead of `==` for Strings?
3. What does `final` do in Java?
4. What is method overloading?
5. What's the difference between `for` and enhanced `for`?

### Key Differences to Remember (JS → Java):
- `console.log()` → `System.out.println()`
- `function` → method (inside a class, has return type)
- `undefined` / `null` → `null` (but null on primitives throws errors)
- No `var`, `let`, `const` — Java uses type names
- Arrays are fixed size (use ArrayList for dynamic)

---

## 📝 What to Push to GitHub Today

Create a repo: `java-learning-journey`

Folder structure:
```
java-learning-journey/
├── week1/
│   └── day1/
│       ├── Main.java
│       ├── Calculator.java
│       ├── FizzBuzz.java
│       ├── Pattern.java
│       └── MaxFinder.java
```

---

## ✅ Day 1 Checklist

- [ ] JDK 17+ installed and verified
- [ ] IntelliJ IDEA installed
- [ ] Hello World program ran successfully
- [ ] Practiced variables and data types
- [ ] Practiced Strings and string methods
- [ ] Practiced if-else and switch
- [ ] Practiced loops (for, while, enhanced for)
- [ ] Practiced methods with return types
- [ ] Practiced arrays
- [ ] Built Calculator program
- [ ] Built FizzBuzz program
- [ ] Built Pattern program
- [ ] Built MaxFinder program
- [ ] Pushed all code to GitHub

---

## 🔮 Tomorrow: Day 2

**Topic:** OOP — Classes, Objects, Constructors
You'll create `User` and `Product` classes — directly relevant to your React data models!
