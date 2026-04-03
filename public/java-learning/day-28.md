# ☕ Day 28 — Final Project: Part 1 (Setup + Auth + Users)

> **Week:** 4 of 4 (Final Project) | **Phase:** Production Build
> **Date:** April 30, 2026
> **Estimated Time:** 6–8 hours (Major build day)

---

## 🎯 Goal for Today
Build the foundation of your final portfolio project — a full-stack backend called **DevConnect API** (or name it what you want). This is the project you'll show in interviews.

---

## 📋 Final Project: DevConnect API

A developer community platform backend.

### Features:
- 🔐 JWT Authentication (register, login, refresh)
- 👤 User management with profiles
- 📝 Posts (questions/articles) with tags
- 💬 Comments on posts
- 🔖 Bookmarks
- 👍 Upvotes on posts
- 🔍 Search and pagination

### Tech Stack:
- Java 17 + Spring Boot 3.x
- Spring Security + JWT
- Spring Data JPA + MySQL
- Bean Validation
- Swagger/OpenAPI docs

---

## 🏗️ Project Structure

```
com.devconnect.api/
├── config/
│   ├── SecurityConfig.java
│   ├── JwtConfig.java
│   └── SwaggerConfig.java
├── entity/
│   ├── User.java
│   ├── Post.java
│   ├── Comment.java
│   ├── Tag.java
│   ├── Bookmark.java
│   └── Vote.java
├── repository/
│   ├── UserRepository.java
│   ├── PostRepository.java
│   ├── CommentRepository.java
│   ├── TagRepository.java
│   ├── BookmarkRepository.java
│   └── VoteRepository.java
├── service/
│   ├── AuthService.java
│   ├── UserService.java
│   ├── PostService.java
│   └── CommentService.java
├── controller/
│   ├── AuthController.java
│   ├── UserController.java
│   └── PostController.java
├── dto/ (request + response for each)
├── mapper/
├── exception/
├── security/
│   ├── JwtService.java
│   ├── JwtFilter.java
│   └── UserPrincipal.java
└── DevConnectApplication.java
```

---

## 💻 Build Today

### 1. Spring Initializr Setup

Dependencies to add:
- Spring Web
- Spring Data JPA
- Spring Security
- MySQL Driver
- Spring Boot Validation
- Springdoc OpenAPI

---

### 2. Core Entities (Day 28 Focus)

```java
// User.java — complete entity
@Entity
@Table(name = "users",
    uniqueConstraints = @UniqueConstraint(columnNames = "email"))
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, unique = true, length = 150)
    private String email;

    @Column(nullable = false)
    private String password;

    @Column(length = 20)
    private String role = "USER"; // USER, ADMIN, MODERATOR

    @Column(length = 500)
    private String bio;

    @Column(name = "avatar_url")
    private String avatarUrl;

    @Column(name = "github_url")
    private String githubUrl;

    @Column(name = "reputation")
    private int reputation = 0;

    @Column(name = "is_active")
    private boolean active = true;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "author", cascade = CascadeType.ALL)
    private List<Post> posts = new ArrayList<>();

    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL)
    private List<Bookmark> bookmarks = new ArrayList<>();

    @PrePersist
    void onCreate() { createdAt = updatedAt = LocalDateTime.now(); }

    @PreUpdate
    void onUpdate() { updatedAt = LocalDateTime.now(); }

    // Constructors, getters, setters...
    public User() {}

    public User(String name, String email, String password) {
        this.name = name; this.email = email; this.password = password;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getPassword() { return password; }
    public String getRole() { return role; }
    public String getBio() { return bio; }
    public String getAvatarUrl() { return avatarUrl; }
    public String getGithubUrl() { return githubUrl; }
    public int getReputation() { return reputation; }
    public boolean isActive() { return active; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public List<Post> getPosts() { return posts; }

    public void setName(String name) { this.name = name; }
    public void setEmail(String email) { this.email = email; }
    public void setPassword(String password) { this.password = password; }
    public void setRole(String role) { this.role = role; }
    public void setBio(String bio) { this.bio = bio; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    public void setGithubUrl(String githubUrl) { this.githubUrl = githubUrl; }
    public void setReputation(int reputation) { this.reputation = reputation; }
    public void setActive(boolean active) { this.active = active; }
}
```

---

### 3. AuthService

```java
@Service
@Transactional
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authManager;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       JwtService jwtService, AuthenticationManager authManager) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authManager = authManager;
    }

    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BusinessException("EMAIL_TAKEN", "Email already registered");
        }

        User user = new User(request.getName(), request.getEmail(),
            passwordEncoder.encode(request.getPassword()));

        User saved = userRepository.save(user);
        UserPrincipal principal = new UserPrincipal(saved);
        String token = jwtService.generateToken(principal);

        return buildAuthResponse(token, saved);
    }

    public AuthResponse login(LoginRequest request) {
        try {
            Authentication auth = authManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
            );
            UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
            String token = jwtService.generateToken(principal);
            User user = userRepository.findByEmail(request.getEmail()).orElseThrow();
            return buildAuthResponse(token, user);
        } catch (AuthenticationException ex) {
            throw new BusinessException("INVALID_CREDENTIALS", "Invalid email or password");
        }
    }

    private AuthResponse buildAuthResponse(String token, User user) {
        return new AuthResponse(token, user.getId(), user.getName(),
            user.getEmail(), user.getRole());
    }
}
```

---

### 4. UserService for Profile

```java
@Service
@Transactional
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(Long id) {
        User user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User", id));
        return UserMapper.toProfile(user);
    }

    public UserProfileResponse updateProfile(Long id, UpdateProfileRequest request,
                                             Long authenticatedUserId) {
        if (!id.equals(authenticatedUserId)) {
            throw new BusinessException("FORBIDDEN", "Cannot update other user's profile");
        }
        User user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User", id));

        if (request.getName() != null) user.setName(request.getName());
        if (request.getBio() != null) user.setBio(request.getBio());
        if (request.getAvatarUrl() != null) user.setAvatarUrl(request.getAvatarUrl());
        if (request.getGithubUrl() != null) user.setGithubUrl(request.getGithubUrl());

        return UserMapper.toProfile(userRepository.save(user));
    }

    public void changePassword(Long id, ChangePasswordRequest request, Long authenticatedUserId) {
        if (!id.equals(authenticatedUserId)) {
            throw new BusinessException("FORBIDDEN", "Cannot change other user's password");
        }
        User user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User", id));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BusinessException("WRONG_PASSWORD", "Current password is incorrect");
        }
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new BusinessException("PASSWORD_MISMATCH", "Passwords don't match");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public PagedResponse<UserSummaryResponse> getAllUsers(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("reputation").descending());
        Page<User> userPage = userRepository.findByActive(true, pageable);
        List<UserSummaryResponse> content = userPage.getContent().stream()
            .map(UserMapper::toSummary)
            .collect(Collectors.toList());
        return PagedResponse.of(userPage, content);
    }
}
```

---

### 5. Auth + User Controllers

```java
@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication", description = "Register and login")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) { this.authService = authService; }

    @PostMapping("/register")
    @Operation(summary = "Register new account")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    @Operation(summary = "Login and get JWT token")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/me")
    @Operation(summary = "Get current user info")
    public ResponseEntity<UserProfileResponse> me(Authentication auth) {
        UserPrincipal p = (UserPrincipal) auth.getPrincipal();
        return ResponseEntity.ok(userService.getProfile(p.getId()));
    }
}

@RestController
@RequestMapping("/api/users")
@Tag(name = "Users", description = "User profiles and management")
public class UserController {

    private final UserService userService;

    @GetMapping
    @Operation(summary = "Get all users (paginated)")
    public ResponseEntity<PagedResponse<UserSummaryResponse>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(userService.getAllUsers(page, size));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get user profile")
    public ResponseEntity<UserProfileResponse> getProfile(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getProfile(id));
    }

    @PutMapping("/{id}/profile")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<UserProfileResponse> updateProfile(
            @PathVariable Long id,
            @Valid @RequestBody UpdateProfileRequest request,
            Authentication auth) {
        UserPrincipal p = (UserPrincipal) auth.getPrincipal();
        return ResponseEntity.ok(userService.updateProfile(id, request, p.getId()));
    }

    @PatchMapping("/{id}/password")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> changePassword(
            @PathVariable Long id,
            @Valid @RequestBody ChangePasswordRequest request,
            Authentication auth) {
        UserPrincipal p = (UserPrincipal) auth.getPrincipal();
        userService.changePassword(id, request, p.getId());
        return ResponseEntity.noContent().build();
    }
}
```

---

## ✅ Day 28 Checklist

- [ ] New project created (DevConnect API)
- [ ] All dependencies added to pom.xml
- [ ] User entity with all fields
- [ ] AuthService (register + login)
- [ ] UserService (profile CRUD + password change)
- [ ] AuthController + UserController
- [ ] JWT auth fully working
- [ ] Register, Login, Get Profile tested in Postman
- [ ] Pushed to GitHub with commit "Day 28: Auth + User management"

---

## 🔮 Tomorrow: Day 29
**Topic:** Final Project Part 2 — Posts, Comments, Tags, Bookmarks, Votes
