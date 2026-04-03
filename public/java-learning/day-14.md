# ☕ Day 14 — Mini Project: Task Manager API

> **Week:** 2 of 4 (Week End Project) | **Phase:** Spring Boot Core
> **Date:** April 16, 2026
> **Estimated Time:** 6 hours (project day — build more, learn less)

---

## 🎯 Goal for Today
Build a complete **Task Manager REST API** from scratch — no guidance, just the spec. This tests everything from Weeks 1 & 2.

---

## 📋 Project Spec

### Task Manager API

**Entities:**
- `Task` — a to-do task
- `User` — owner of tasks (basic)

**Task Properties:**
```
id          - int
title       - String (required)
description - String
status      - Enum: PENDING, IN_PROGRESS, COMPLETED, CANCELLED
priority    - Enum: LOW, MEDIUM, HIGH, URGENT
dueDate     - String (yyyy-MM-dd)
userId      - int (owner)
createdAt   - String
```

**Endpoints to Build:**

| Method | URL | Description |
|--------|-----|-------------|
| GET | /api/tasks | Get all tasks |
| GET | /api/tasks/{id} | Get task by ID |
| GET | /api/tasks/user/{userId} | Tasks by user |
| GET | /api/tasks/status/{status} | Tasks by status |
| GET | /api/tasks/priority/{priority} | Tasks by priority |
| POST | /api/tasks | Create task |
| PUT | /api/tasks/{id} | Update task |
| PATCH | /api/tasks/{id}/status | Change status only |
| DELETE | /api/tasks/{id} | Delete task |
| GET | /api/tasks/stats | Stats (count per status) |

---

## 🏗️ Build It Step by Step

### Step 1: Enums (10 min)

```java
public enum TaskStatus {
    PENDING, IN_PROGRESS, COMPLETED, CANCELLED
}

public enum Priority {
    LOW, MEDIUM, HIGH, URGENT
}
```

### Step 2: Task Model (15 min)
Create `Task.java` with all fields above.

### Step 3: DTOs (20 min)
- `CreateTaskRequest` (title, description, priority, dueDate, userId)
- `UpdateTaskRequest` (same as Create)
- `TaskResponse` (all fields including computed ones)
- `StatusUpdateRequest` (just `{ "status": "COMPLETED" }`)

### Step 4: Repository (20 min)
```java
public interface TaskRepository {
    Task save(Task task);
    Optional<Task> findById(int id);
    List<Task> findAll();
    List<Task> findByUserId(int userId);
    List<Task> findByStatus(TaskStatus status);
    List<Task> findByPriority(Priority priority);
    boolean delete(int id);
    boolean existsById(int id);
}
```

### Step 5: Service (40 min)
Implement all business logic.

### Step 6: Controller (30 min)
Implement all endpoints.

### Step 7: GlobalExceptionHandler (15 min)
Handle `TaskNotFoundException`.

---

## 📝 Full Solution Reference

```java
// Task.java — Model
public class Task {
    private int id;
    private String title;
    private String description;
    private TaskStatus status;
    private Priority priority;
    private String dueDate;
    private int userId;
    private String createdAt;

    public Task() {}

    public Task(int id, String title, String description, Priority priority,
                String dueDate, int userId) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.priority = priority;
        this.dueDate = dueDate;
        this.userId = userId;
        this.status = TaskStatus.PENDING;
        this.createdAt = java.time.LocalDate.now().toString();
    }

    public int getId() { return id; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public TaskStatus getStatus() { return status; }
    public Priority getPriority() { return priority; }
    public String getDueDate() { return dueDate; }
    public int getUserId() { return userId; }
    public String getCreatedAt() { return createdAt; }

    public void setId(int id) { this.id = id; }
    public void setTitle(String title) { this.title = title; }
    public void setDescription(String description) { this.description = description; }
    public void setStatus(TaskStatus status) { this.status = status; }
    public void setPriority(Priority priority) { this.priority = priority; }
    public void setDueDate(String dueDate) { this.dueDate = dueDate; }
    public void setUserId(int userId) { this.userId = userId; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
```

```java
// TaskServiceImpl.java — Service Logic
@Service
public class TaskServiceImpl implements TaskService {

    private static final Logger log = LoggerFactory.getLogger(TaskServiceImpl.class);
    private final TaskRepository repository;

    public TaskServiceImpl(TaskRepository repository) {
        this.repository = repository;
    }

    @Override
    public TaskResponse createTask(CreateTaskRequest request) {
        if (request.getTitle() == null || request.getTitle().isBlank()) {
            throw new IllegalArgumentException("Title is required");
        }

        Task task = new Task(
            0,
            request.getTitle(),
            request.getDescription(),
            request.getPriority() != null ? request.getPriority() : Priority.MEDIUM,
            request.getDueDate(),
            request.getUserId()
        );

        Task saved = repository.save(task);
        log.info("Task created: id={}, title={}", saved.getId(), saved.getTitle());
        return TaskMapper.toResponse(saved);
    }

    @Override
    public TaskResponse getTaskById(int id) {
        return repository.findById(id)
            .map(TaskMapper::toResponse)
            .orElseThrow(() -> new TaskNotFoundException(id));
    }

    @Override
    public List<TaskResponse> getAllTasks() {
        return repository.findAll().stream()
            .map(TaskMapper::toResponse)
            .collect(Collectors.toList());
    }

    @Override
    public List<TaskResponse> getTasksByUser(int userId) {
        return repository.findByUserId(userId).stream()
            .map(TaskMapper::toResponse)
            .collect(Collectors.toList());
    }

    @Override
    public List<TaskResponse> getTasksByStatus(TaskStatus status) {
        return repository.findByStatus(status).stream()
            .map(TaskMapper::toResponse)
            .collect(Collectors.toList());
    }

    @Override
    public List<TaskResponse> getTasksByPriority(Priority priority) {
        return repository.findByPriority(priority).stream()
            .map(TaskMapper::toResponse)
            .collect(Collectors.toList());
    }

    @Override
    public TaskResponse updateTask(int id, CreateTaskRequest request) {
        Task task = repository.findById(id).orElseThrow(() -> new TaskNotFoundException(id));
        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        task.setPriority(request.getPriority());
        task.setDueDate(request.getDueDate());
        return TaskMapper.toResponse(repository.save(task));
    }

    @Override
    public TaskResponse updateStatus(int id, TaskStatus newStatus) {
        Task task = repository.findById(id).orElseThrow(() -> new TaskNotFoundException(id));
        task.setStatus(newStatus);
        log.info("Task {} status updated to {}", id, newStatus);
        return TaskMapper.toResponse(repository.save(task));
    }

    @Override
    public void deleteTask(int id) {
        if (!repository.existsById(id)) throw new TaskNotFoundException(id);
        repository.delete(id);
        log.info("Task {} deleted", id);
    }

    @Override
    public Map<String, Long> getStats() {
        List<Task> all = repository.findAll();
        return all.stream()
            .collect(Collectors.groupingBy(
                t -> t.getStatus().toString(),
                Collectors.counting()
            ));
    }
}
```

```java
// TaskController.java
@RestController
@RequestMapping("/api/tasks")
@CrossOrigin(origins = "*")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public ResponseEntity<List<TaskResponse>> getAll() {
        return ResponseEntity.ok(taskService.getAllTasks());
    }

    @GetMapping("/{id}")
    public ResponseEntity<TaskResponse> getById(@PathVariable int id) {
        return ResponseEntity.ok(taskService.getTaskById(id));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<TaskResponse>> getByUser(@PathVariable int userId) {
        return ResponseEntity.ok(taskService.getTasksByUser(userId));
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<TaskResponse>> getByStatus(@PathVariable TaskStatus status) {
        return ResponseEntity.ok(taskService.getTasksByStatus(status));
    }

    @GetMapping("/priority/{priority}")
    public ResponseEntity<List<TaskResponse>> getByPriority(@PathVariable Priority priority) {
        return ResponseEntity.ok(taskService.getTasksByPriority(priority));
    }

    @PostMapping
    public ResponseEntity<TaskResponse> create(@RequestBody CreateTaskRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(taskService.createTask(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TaskResponse> update(
            @PathVariable int id, @RequestBody CreateTaskRequest request) {
        return ResponseEntity.ok(taskService.updateTask(id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<TaskResponse> updateStatus(
            @PathVariable int id, @RequestBody Map<String, String> body) {
        TaskStatus status = TaskStatus.valueOf(body.get("status").toUpperCase());
        return ResponseEntity.ok(taskService.updateStatus(id, status));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable int id) {
        taskService.deleteTask(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Long>> stats() {
        return ResponseEntity.ok(taskService.getStats());
    }
}
```

---

## 🧪 Sample Test Data (Postman Collection)

Create 5 tasks:
```json
POST /api/tasks
{ "title": "Setup Spring Boot project", "description": "Initialize and configure", "priority": "HIGH", "dueDate": "2026-04-05", "userId": 1 }
{ "title": "Create REST endpoints", "description": "CRUD for all entities", "priority": "HIGH", "dueDate": "2026-04-08", "userId": 1 }
{ "title": "Write unit tests", "description": "Test all service methods", "priority": "MEDIUM", "dueDate": "2026-04-10", "userId": 2 }
{ "title": "Setup database", "description": "Configure JPA and MySQL", "priority": "HIGH", "dueDate": "2026-04-12", "userId": 1 }
{ "title": "Deploy to server", "description": "Build JAR and deploy", "priority": "LOW", "dueDate": "2026-05-01", "userId": 2 }
```

Then:
- Change task 1 status to `IN_PROGRESS`
- Change task 2 status to `COMPLETED`
- Get all tasks by userId 1
- Get all COMPLETED tasks
- Get stats

---

## ✅ Week 2 Summary

You've built THREE APIs this week:
1. **Users API** (Day 9) — CRUD users
2. **Products API** (Day 13) — Full product catalog
3. **Task Manager** (Day 14) — Complete task management

**You now know:**
- Spring Boot project setup
- REST controllers and HTTP methods
- DTOs and JSON mapping
- Dependency Injection (3-layer arch)
- Configuration and logging
- GlobalExceptionHandler

---

## 🔮 Tomorrow: Day 15
**Topic:** Week 3 begins — Database setup (MySQL/Postgres) + JPA intro
Your in-memory storage gets a real database!
