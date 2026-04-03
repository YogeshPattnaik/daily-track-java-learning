# ☕ Day 24 — Role-Based Access Control (RBAC)

> **Week:** 4 of 4 | **Phase:** Advanced + Production
> **Date:** April 26, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Implement role-based access control so admins, managers, and users can access different endpoints. By end of day, your API will enforce permissions properly.

---

## 🌅 Morning Block — RBAC Theory (1 hr)

### What is RBAC?
- **Admin** → full access
- **Manager** → read + limited write
- **User** → only their own data

### Ways to Apply Security in Spring:

| Method | Where | Description |
|--------|-------|-------------|
| `hasRole("ADMIN")` | SecurityConfig | URL-level security |
| `@PreAuthorize` | Method-level | Fine-grained control |
| `@PostAuthorize` | Method-level | Check after execution |
| `@Secured` | Method-level | Simple role check |

---

## 💻 Main Block — Implement RBAC (3.5 hrs)

### Step 1: Enable Method Security

```java
@Configuration
@EnableWebSecurity
@EnableMethodSecurity // enables @PreAuthorize, @PostAuthorize
public class SecurityConfig {
    // ... rest of config
}
```

---

### Step 2: @PreAuthorize in Controllers

```java
import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/users")
public class UserController {

    // Any authenticated user
    @GetMapping("/me")
    public ResponseEntity<UserResponse> getMyProfile(Authentication auth) {
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        return ResponseEntity.ok(userService.getUserById(principal.getId()));
    }

    // ADMIN only — URL level
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PagedResponse<UserResponse>> getAllUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(userService.getAllUsersPaged(page, size));
    }

    // ADMIN or MANAGER
    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Map<String, Object>> getStats() {
        return ResponseEntity.ok(userService.getUserStats());
    }

    // User can update ONLY themselves, ADMIN can update anyone
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or @securityService.isCurrentUser(#id, authentication)")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRequest request) {
        return ResponseEntity.ok(userService.updateUser(id, request));
    }

    // ADMIN only
    @PatchMapping("/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> changeRole(
            @PathVariable Long id,
            @RequestParam String role) {
        return ResponseEntity.ok(userService.changeUserRole(id, role));
    }

    // ADMIN only
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }
}
```

---

### Step 3: SecurityService for Custom Checks

```java
@Service("securityService") // name needed for SpEL reference in @PreAuthorize
public class SecurityService {

    // Check if authenticated user is the same as requested user
    public boolean isCurrentUser(Long userId, Authentication authentication) {
        if (authentication == null) return false;
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return principal.getId().equals(userId);
    }

    // Check if authenticated user is post author
    public boolean isPostAuthor(Long postId, Authentication authentication,
                                 PostRepository postRepository) {
        if (authentication == null) return false;
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return postRepository.findById(postId)
            .map(p -> p.getAuthor().getId().equals(principal.getId()))
            .orElse(false);
    }
}
```

---

### Step 4: Post Controller with RBAC

```java
@RestController
@RequestMapping("/api/posts")
public class PostController {

    private final PostService postService;

    // Public endpoints — no auth needed
    @GetMapping
    public ResponseEntity<PagedResponse<PostResponse>> getPublishedPosts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(postService.getPublishedPosts(page, size, "desc"));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PostDetailResponse> getPost(@PathVariable Long id) {
        return ResponseEntity.ok(postService.getPostWithDetails(id));
    }

    // Create — any authenticated user
    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PostResponse> createPost(
            @Valid @RequestBody CreatePostRequest request,
            Authentication auth) {
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(postService.createPost(request, principal.getId()));
    }

    // Update — only author or admin
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or @securityService.isPostAuthor(#id, authentication)")
    public ResponseEntity<PostResponse> updatePost(
            @PathVariable Long id,
            @Valid @RequestBody CreatePostRequest request,
            Authentication auth) {
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        return ResponseEntity.ok(postService.updatePost(id, principal.getId(), request));
    }

    // Publish — author only (not even admin, business decision)
    @PatchMapping("/{id}/publish")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PostResponse> publish(
            @PathVariable Long id, Authentication auth) {
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        return ResponseEntity.ok(postService.publishPost(id, principal.getId()));
    }

    // Delete — author or admin
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or @securityService.isPostAuthor(#id, authentication)")
    public ResponseEntity<Void> deletePost(
            @PathVariable Long id, Authentication auth) {
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        boolean isAdmin = principal.getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        postService.deletePost(id, principal.getId(), isAdmin);
        return ResponseEntity.noContent().build();
    }

    // Admin only — get all posts (including drafts)
    @GetMapping("/admin/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PagedResponse<PostResponse>> getAllPostsAdmin(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(postService.getAllPostsAdmin(page, size));
    }
}
```

---

### Step 5: Custom Access Denied Handler

```java
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;

@Component
public class CustomAccessDeniedHandler implements AccessDeniedHandler {

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response,
                       AccessDeniedException ex) throws IOException {
        response.setContentType("application/json");
        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
        response.getWriter().write("""
            {
                "status": 403,
                "code": "FORBIDDEN",
                "message": "You don't have permission to access this resource"
            }
        """);
    }
}

// Add to SecurityConfig
http.exceptionHandling(ex -> ex
    .accessDeniedHandler(accessDeniedHandler)
);
```

---

### Step 6: Test RBAC Scenarios in Postman

```
Setup:
1. Register alice (USER)
2. Register bob (USER)  
3. Login as alice → token_alice
4. Manually set bob's role to ADMIN in DB (or add admin register endpoint)

Test:
5. GET /api/users (admin only)
   - With token_alice (USER) → 403 Forbidden
   - With token_admin (ADMIN) → 200 OK

6. PUT /api/users/1 (own or admin)
   - alice updating herself (userId=1) with token_alice → 200
   - alice updating bob (userId=2) with token_alice → 403
   - admin updating anyone → 200

7. POST /api/posts with token_alice → 201 Created
8. DELETE that post with token_bob (different user) → 403
9. DELETE that post with admin token → 200

10. GET /api/posts (public) → 200 (no token needed)
```

---

## ✅ Day 24 Checklist

- [ ] @EnableMethodSecurity added to config
- [ ] Used @PreAuthorize("hasRole('ADMIN')") on endpoints
- [ ] Used @PreAuthorize("hasAnyRole(...)") for multiple roles
- [ ] Created SecurityService for custom ownership checks
- [ ] Used @PreAuthorize with SpEL expression (@securityService.isCurrentUser)
- [ ] Extracted current user from Authentication in controllers
- [ ] Created custom AccessDeniedHandler
- [ ] Tested all RBAC scenarios
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 25
**Topic:** Logging + advanced error handling + production-quality improvements
