# ☕ Day 8 — What is Spring Boot + First Project Setup

> **Week:** 2 of 4 | **Phase:** Spring Boot Core
> **Date:** April 10, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Understand what Spring and Spring Boot are, create your first Spring Boot project, and have a running web application. By end of day, your app should respond to HTTP requests.

---

## 🌅 Morning Block — Theory: Spring vs Spring Boot (1.5 hrs)

### What Problem Does Spring Solve?

Imagine building a backend in pure Java (no frameworks):
- You'd manually create HTTP connections
- You'd parse raw JSON yourself
- You'd manually manage database connections
- You'd wire everything together yourself

**Spring Framework** solves this by providing pre-built infrastructure so you focus on business logic.

**Spring Boot** makes Spring even easier — it:
- Auto-configures everything (no XML config needed)
- Embeds a web server (Tomcat) so you don't deploy to external server
- Provides sensible defaults
- Allows running with `java -jar myapp.jar`

### React Analogy:
```
React    = Component-based UI development
Next.js  = React + routing + SSR + conventions

Spring   = Java backend infrastructure
Spring Boot = Spring + auto-config + embedded server + conventions
```

---

### Spring Boot Architecture

```
Client (Browser/Postman/React App)
         |
         ↓ HTTP Request
   [Controller Layer]       ← @RestController
         |
         ↓
   [Service Layer]          ← @Service (business logic)
         |
         ↓
   [Repository Layer]       ← @Repository (database)
         |
         ↓
      [Database]
```

This is the same pattern as your CLI app:
- `Main.java` → `@RestController`
- `UserService.java` → `@Service` (same name!)
- `HashMap` storage → `@Repository` + Database

---

### Spring's Core: Dependency Injection (Brief)

Spring manages your objects — you don't use `new` keyword manually:

```javascript
// React context — similar concept!
const UserContext = createContext();
// Components get UserService injected via context
```

```java
// Spring Dependency Injection
@Service
public class UserService {
    // Spring creates and manages this
}

@RestController
public class UserController {
    @Autowired
    private UserService userService; // Spring INJECTS this — no 'new' needed!
}
```

---

## 💻 Main Block — Create Your First Spring Boot Project (3.5 hrs)

### Step 1: Create Project via Spring Initializr (15 min)

**Option A: Online (Easiest)**
1. Go to: https://start.spring.io
2. Fill in:
   - **Project:** Maven
   - **Language:** Java
   - **Spring Boot:** 3.2.x (latest stable)
   - **Group:** com.learning
   - **Artifact:** spring-basics
   - **Packaging:** Jar
   - **Java:** 17
3. Click **Add Dependencies** → Add:
   - `Spring Web` (for REST APIs)
4. Click **Generate** → Download ZIP → Extract

**Option B: IntelliJ (Better for IDE)**
1. File → New Project → Spring Initializr
2. Fill same details as above
3. Add `Spring Web` dependency
4. Click Next → Finish

---

### Step 2: Understand Project Structure

```
spring-basics/
├── src/
│   ├── main/
│   │   ├── java/
│   │   │   └── com/learning/springbasics/
│   │   │       └── SpringBasicsApplication.java  ← Entry point
│   │   └── resources/
│   │       └── application.properties            ← Configuration
│   └── test/
│       └── java/...                              ← Tests
├── pom.xml                                       ← Like package.json
└── ...
```

**`pom.xml`** is Maven's equivalent of `package.json`:
```xml
<!-- This is what Spring Web dependency looks like in pom.xml -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
</dependency>
```

---

### Step 3: Main Application Class

```java
// SpringBasicsApplication.java — the entry point
package com.learning.springbasics;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication // This single annotation does a LOT:
// 1. @Configuration — marks as config class
// 2. @EnableAutoConfiguration — auto-configures Spring
// 3. @ComponentScan — scans for all @Component, @Service, @Controller

public class SpringBasicsApplication {
    public static void main(String[] args) {
        SpringApplication.run(SpringBasicsApplication.class, args);
        // This starts the embedded Tomcat server
        // Like `npm start` in React!
    }
}
```

**Run it:**
- In IntelliJ: Click green ▶️ button
- In terminal: `./mvnw spring-boot:run` (Mac/Linux) or `mvnw.cmd spring-boot:run` (Windows)

You should see:
```
  .   ____          _            __ _ _
 /\\ / ___'_ __ _ _(_)_ __  __ _ \ \ \ \
( ( )\___ | '_ | '_| | '_ \/ _` | \ \ \ \
 \\/  ___)| |_)| | | | | || (_| |  ) ) ) )
  '  |____| .__|_| |_|_| |_\__, | / / / /
 =========|_|==============|___/=/_/_/_/
 :: Spring Boot ::                (v3.2.x)
...
Tomcat started on port(s): 8080
Started SpringBasicsApplication in 2.345 seconds
```

🎉 Your server is running at `http://localhost:8080`!

---

### Step 4: Your First REST Controller

```java
package com.learning.springbasics.controller;

import org.springframework.web.bind.annotation.*;

@RestController  // Combines @Controller + @ResponseBody
@RequestMapping("/api") // Base path for all methods in this controller
public class HelloController {

    // GET http://localhost:8080/api/hello
    @GetMapping("/hello")
    public String hello() {
        return "Hello from Spring Boot! I'm a React developer learning Java.";
    }

    // GET http://localhost:8080/api/greet/Alice
    @GetMapping("/greet/{name}")
    public String greet(@PathVariable String name) {
        return "Hello, " + name + "! Welcome to Spring Boot!";
    }

    // GET http://localhost:8080/api/add?a=5&b=3
    @GetMapping("/add")
    public String add(@RequestParam int a, @RequestParam int b) {
        return a + " + " + b + " = " + (a + b);
    }

    // POST http://localhost:8080/api/echo
    @PostMapping("/echo")
    public String echo(@RequestBody String message) {
        return "You sent: " + message;
    }
}
```

**Test with Postman or browser:**
- `GET http://localhost:8080/api/hello`
- `GET http://localhost:8080/api/greet/Yogesh`
- `GET http://localhost:8080/api/add?a=10&b=5`

---

### Step 5: Return JSON Instead of Strings

```java
package com.learning.springbasics.controller;

import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api")
public class DataController {

    // Spring Boot automatically converts Java objects to JSON!
    @GetMapping("/user")
    public Map<String, Object> getUser() {
        Map<String, Object> user = new HashMap<>();
        user.put("id", 1);
        user.put("name", "Yogesh");
        user.put("role", "Developer");
        user.put("active", true);
        return user; // → {"id": 1, "name": "Yogesh", "role": "Developer", "active": true}
    }

    @GetMapping("/users")
    public List<Map<String, Object>> getUsers() {
        List<Map<String, Object>> users = new ArrayList<>();

        Map<String, Object> u1 = new HashMap<>();
        u1.put("id", 1); u1.put("name", "Alice"); u1.put("role", "ADMIN");
        users.add(u1);

        Map<String, Object> u2 = new HashMap<>();
        u2.put("id", 2); u2.put("name", "Bob"); u2.put("role", "USER");
        users.add(u2);

        return users; // → JSON array
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        Map<String, Object> status = new HashMap<>();
        status.put("status", "UP");
        status.put("message", "Spring Boot is running!");
        status.put("timestamp", LocalDateTime.now().toString());
        status.put("version", "1.0.0");
        return status;
    }
}
```

---

### Step 6: ResponseEntity — Proper HTTP Responses

```java
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

@RestController
@RequestMapping("/api/v1")
public class ProperController {

    @GetMapping("/ok")
    public ResponseEntity<String> ok() {
        return ResponseEntity.ok("All good!"); // 200 OK
    }

    @PostMapping("/create")
    public ResponseEntity<Map<String, Object>> create(@RequestBody Map<String, String> body) {
        Map<String, Object> response = new HashMap<>();
        response.put("created", true);
        response.put("name", body.get("name"));
        return ResponseEntity.status(HttpStatus.CREATED).body(response); // 201 Created
    }

    @GetMapping("/notfound")
    public ResponseEntity<String> notFound() {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Item not found"); // 404
    }

    @GetMapping("/error")
    public ResponseEntity<Map<String, String>> error() {
        Map<String, String> error = new HashMap<>();
        error.put("error", "Something went wrong");
        error.put("code", "INTERNAL_ERROR");
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(error); // 500
    }
}
```

---

### Step 7: Configure Port (application.properties)

```properties
# src/main/resources/application.properties
server.port=8080
spring.application.name=spring-basics

# Optional: Change context path
# server.servlet.context-path=/api
```

---

## 🌙 Evening Block — Revision

### Key Annotations You've Learned:

| Annotation | Purpose |
|------------|---------|
| `@SpringBootApplication` | Entry point, auto-config |
| `@RestController` | HTTP REST controller |
| `@RequestMapping("/path")` | Base path for controller |
| `@GetMapping("/path")` | Handle GET request |
| `@PostMapping("/path")` | Handle POST request |
| `@PathVariable` | Extract from URL `/users/{id}` |
| `@RequestParam` | Extract from query `?name=value` |
| `@RequestBody` | Extract from request body (JSON) |
| `ResponseEntity<T>` | Control HTTP status + body |

---

## ✅ Day 8 Checklist

- [ ] Created Spring Boot project via Spring Initializr
- [ ] Understand project structure and pom.xml
- [ ] App runs on localhost:8080
- [ ] Created HelloController with 4 endpoints
- [ ] Returning JSON from controller
- [ ] Used ResponseEntity for proper HTTP codes
- [ ] Tested all endpoints in Postman/browser
- [ ] Pushed project to GitHub

---

## 🔮 Tomorrow: Day 9
**Topic:** REST API deep dive — GET, POST, PUT, DELETE with proper patterns
You'll build Hello API → Real endpoints!
