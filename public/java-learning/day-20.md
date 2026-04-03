# ☕ Day 20 — Pagination, Sorting & Filtering

> **Week:** 3 of 4 | **Phase:** Database + Real Backend
> **Date:** April 22, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Implement professional pagination, sorting, and filtering for your APIs. This is essential for any real-world app with large datasets.

---

## 🌅 Morning Block — Pagination Theory (1.5 hrs)

### Why Pagination?
If you have 100,000 users in your DB and you do `findAll()`, you load all 100k records into memory — that's a disaster! Pagination returns a page at a time.

### Spring Data Pagination Built-in

```java
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

// JpaRepository already supports Pageable!
public interface UserRepository extends JpaRepository<User, Long> {
    // These are available without any extra code:
    // findAll(Pageable pageable)
    // findAll(Sort sort)

    Page<User> findByRole(String role, Pageable pageable);
    Page<User> findByActive(boolean active, Pageable pageable);
}
```

---

## 💻 Main Block — Pagination Implementation (3.5 hrs)

### Step 1: Pageable in Repository

```java
public interface UserRepository extends JpaRepository<User, Long> {
    Page<User> findByRole(String role, Pageable pageable);
    Page<User> findByActive(boolean active, Pageable pageable);

    @Query("SELECT u FROM User u WHERE " +
           "(:role IS NULL OR u.role = :role) AND " +
           "(:active IS NULL OR u.active = :active) AND " +
           "(:keyword IS NULL OR LOWER(u.name) LIKE LOWER(CONCAT('%', :keyword, '%')))")
    Page<User> findWithFilters(
        @Param("role") String role,
        @Param("active") Boolean active,
        @Param("keyword") String keyword,
        Pageable pageable
    );
}
```

---

### Step 2: Paginated Response DTO

```java
public class PagedResponse<T> {
    private List<T> content;
    private int page;
    private int size;
    private long totalElements;
    private int totalPages;
    private boolean first;
    private boolean last;
    private boolean empty;

    public PagedResponse(Page<T> page) {
        this.content = page.getContent();
        this.page = page.getNumber();
        this.size = page.getSize();
        this.totalElements = page.getTotalElements();
        this.totalPages = page.getTotalPages();
        this.first = page.isFirst();
        this.last = page.isLast();
        this.empty = page.isEmpty();
    }

    // Alternative: build from mapped content
    public static <T, E> PagedResponse<T> of(Page<E> page, List<T> content) {
        PagedResponse<T> response = new PagedResponse<>();
        response.content = content;
        response.page = page.getNumber();
        response.size = page.getSize();
        response.totalElements = page.getTotalElements();
        response.totalPages = page.getTotalPages();
        response.first = page.isFirst();
        response.last = page.isLast();
        response.empty = page.isEmpty();
        return response;
    }

    // All getters...
    public List<T> getContent() { return content; }
    public int getPage() { return page; }
    public int getSize() { return size; }
    public long getTotalElements() { return totalElements; }
    public int getTotalPages() { return totalPages; }
    public boolean isFirst() { return first; }
    public boolean isLast() { return last; }
    public boolean isEmpty() { return empty; }
}
```

---

### Step 3: Service with Pagination

```java
@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public PagedResponse<UserResponse> getAllUsersPaged(
            int page, int size, String sortBy, String sortDir,
            String role, Boolean active, String keyword) {

        // Build sort direction
        Sort.Direction direction = sortDir.equalsIgnoreCase("desc")
            ? Sort.Direction.DESC : Sort.Direction.ASC;

        // Validate sort field to prevent injection
        List<String> allowedSortFields = List.of("name", "email", "role", "createdAt");
        if (!allowedSortFields.contains(sortBy)) {
            sortBy = "name";
        }

        // Build Pageable
        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));

        // Query with filters
        Page<User> userPage = userRepository.findWithFilters(role, active, keyword, pageable);

        // Map to DTOs
        List<UserResponse> content = userPage.getContent().stream()
            .map(UserMapper::toResponse)
            .collect(Collectors.toList());

        return PagedResponse.of(userPage, content);
    }

    public PagedResponse<UserResponse> getUsersByRole(String role, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("name").ascending());
        Page<User> userPage = userRepository.findByRole(role, pageable);
        List<UserResponse> content = userPage.getContent().stream()
            .map(UserMapper::toResponse)
            .collect(Collectors.toList());
        return PagedResponse.of(userPage, content);
    }
}
```

---

### Step 4: Controller with Pagination Parameters

```java
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    // GET /api/users?page=0&size=10&sortBy=name&sortDir=asc&role=ADMIN&keyword=alice
    @GetMapping
    public ResponseEntity<PagedResponse<UserResponse>> getAllUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "name") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String keyword) {

        if (size > 100) size = 100; // max page size protection

        PagedResponse<UserResponse> response = userService.getAllUsersPaged(
            page, size, sortBy, sortDir, role, active, keyword
        );

        return ResponseEntity.ok(response);
    }
}
```

---

### Step 5: Test Pagination

```bash
# Page 0, 5 per page, sorted by name
GET /api/users?page=0&size=5&sortBy=name&sortDir=asc

# Page 1 (second page)
GET /api/users?page=1&size=5

# Filter by role + paginate
GET /api/users?role=ADMIN&page=0&size=10

# Search with pagination
GET /api/users?keyword=alice&page=0&size=5

# Sort by createdAt descending
GET /api/users?sortBy=createdAt&sortDir=desc
```

Expected response:
```json
{
    "content": [
        { "id": 1, "name": "Alice Johnson", "email": "alice@example.com", "role": "ADMIN" },
        { "id": 3, "name": "Bob Smith", "email": "bob@example.com", "role": "USER" }
    ],
    "page": 0,
    "size": 5,
    "totalElements": 25,
    "totalPages": 5,
    "first": true,
    "last": false,
    "empty": false
}
```

---

### Step 6: Advanced Filtering with Specification

For complex dynamic filters, use JPA Specifications:

```java
import org.springframework.data.jpa.domain.Specification;
import jakarta.persistence.criteria.*;

public class UserSpecification {

    public static Specification<User> hasRole(String role) {
        return (root, query, cb) ->
            role == null ? null : cb.equal(root.get("role"), role);
    }

    public static Specification<User> isActive(Boolean active) {
        return (root, query, cb) ->
            active == null ? null : cb.equal(root.get("active"), active);
    }

    public static Specification<User> nameLike(String keyword) {
        return (root, query, cb) ->
            keyword == null ? null :
            cb.like(cb.lower(root.get("name")), "%" + keyword.toLowerCase() + "%");
    }

    public static Specification<User> hasDepartment(String dept) {
        return (root, query, cb) ->
            dept == null ? null : cb.equal(root.get("department"), dept);
    }
}

// Repository extends JpaSpecificationExecutor
public interface UserRepository extends JpaRepository<User, Long>,
                                         JpaSpecificationExecutor<User> {
    // JpaSpecificationExecutor adds: findAll(Specification, Pageable)
}

// Service using Specification
@Service
public class UserService {
    public PagedResponse<UserResponse> searchWithSpec(
            String role, Boolean active, String keyword, String dept,
            int page, int size) {

        Specification<User> spec = Specification.where(
            UserSpecification.hasRole(role))
            .and(UserSpecification.isActive(active))
            .and(UserSpecification.nameLike(keyword))
            .and(UserSpecification.hasDepartment(dept));

        Pageable pageable = PageRequest.of(page, size, Sort.by("name"));
        Page<User> userPage = userRepository.findAll(spec, pageable);

        List<UserResponse> content = userPage.getContent().stream()
            .map(UserMapper::toResponse).collect(Collectors.toList());

        return PagedResponse.of(userPage, content);
    }
}
```

---

## ✅ Day 20 Checklist

- [ ] Understand Page, Pageable, PageRequest
- [ ] Implemented paginated repository methods
- [ ] Created PagedResponse DTO
- [ ] Service method accepts pagination + sort + filter params
- [ ] Controller with all query parameters
- [ ] Max page size protection
- [ ] Tested all pagination scenarios in Postman
- [ ] (Bonus) Implemented JPA Specifications
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 21
**Topic:** Week 3 Project — Blog API or E-commerce Backend with full DB
