# ☕ Day 22 — Spring Security: Authentication Basics

> **Week:** 4 of 4 | **Phase:** Advanced + Production
> **Date:** April 24, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Understand how Spring Security works, add it to your project, and set up basic HTTP security. Tomorrow you'll add JWT.

---

## 🌅 Morning Block — Security Theory (1.5 hrs)

### Authentication vs Authorization
- **Authentication** — Who are you? (Login — prove identity)
- **Authorization** — What can you do? (Permissions — role checks)

### Spring Security Flow
```
Request → SecurityFilterChain → (many filters) → Controller
              |
              ↓
    AuthenticationFilter
              |
              ↓ credentials
    AuthenticationManager
              |
              ↓
    UserDetailsService (loads user from DB)
              |
              ↓
    PasswordEncoder (verify password)
              |
              ↓
    SecurityContext (stores authenticated user)
```

---

## 💻 Main Block — Add Spring Security (3.5 hrs)

### Step 1: Add Dependency

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-security</artifactId>
</dependency>
```

⚠️ After adding this, ALL endpoints require login! Default user: `user`, password: in console.

---

### Step 2: UserDetails Implementation

Spring Security needs to know how to load your user:

```java
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import java.util.Collection;
import java.util.List;

public class UserPrincipal implements UserDetails {

    private final Long id;
    private final String name;
    private final String email;
    private final String password;
    private final String role;
    private final boolean active;

    public UserPrincipal(User user) {
        this.id = user.getId();
        this.name = user.getName();
        this.email = user.getEmail();
        this.password = user.getPassword();
        this.role = user.getRole();
        this.active = user.isActive();
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }

    @Override
    public String getUsername() { return email; } // Spring uses this as "username"

    @Override
    public String getPassword() { return password; }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role));
        // "ROLE_" prefix is required by Spring Security
    }

    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return true; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return active; }
}
```

---

### Step 3: UserDetailsService Implementation

```java
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new UsernameNotFoundException("User not found: " + email));
        return new UserPrincipal(user);
    }
}
```

---

### Step 4: Password Encoder

```java
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(); // industry standard
    }
}
```

Now update your UserService to use BCrypt:
```java
@Service
public class UserService {
    private final PasswordEncoder passwordEncoder; // Spring injects this

    public UserService(UserRepository repo, PasswordEncoder passwordEncoder) {
        this.passwordEncoder = passwordEncoder;
    }

    public UserResponse createUser(CreateUserRequest request) {
        User user = new User();
        user.setPassword(passwordEncoder.encode(request.getPassword())); // BCrypt hash!
        // ...
    }

    public boolean verifyPassword(String raw, String encoded) {
        return passwordEncoder.matches(raw, encoded); // compare
    }
}
```

---

### Step 5: Security Configuration

```java
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable()) // disable for REST APIs
            .sessionManagement(sm -> sm
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)) // no sessions (JWT)
            .authorizeHttpRequests(auth -> auth
                // Public endpoints — no auth needed
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/api/posts").permitAll()      // public posts
                .requestMatchers("/api/posts/{id}").permitAll() // read posts
                .requestMatchers("/api/tags").permitAll()
                .requestMatchers("/actuator/**").permitAll()
                // Admin only
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                // Authenticated users only
                .anyRequest().authenticated()
            );

        return http.build();
    }
}
```

---

### Step 6: Basic Auth Login (Today Only — JWT Tomorrow)

```java
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthController(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody CreateUserRequest request) {
        // Check duplicate email
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BusinessException("DUPLICATE_EMAIL", "Email already registered");
        }

        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole("USER");

        User saved = userRepository.save(user);
        return ResponseEntity.status(HttpStatus.CREATED).body(UserMapper.toResponse(saved));
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
            .orElseThrow(() -> new BusinessException("INVALID_CREDENTIALS", "Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new BusinessException("INVALID_CREDENTIALS", "Invalid email or password");
        }

        if (!user.isActive()) {
            throw new BusinessException("ACCOUNT_DISABLED", "Account is disabled");
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Login successful");
        response.put("userId", user.getId());
        response.put("name", user.getName());
        response.put("role", user.getRole());
        response.put("note", "JWT token will be added tomorrow!");

        return ResponseEntity.ok(response);
    }
}
```

---

## ✅ Day 22 Checklist

- [ ] Added spring-boot-starter-security
- [ ] Created UserPrincipal implementing UserDetails
- [ ] Created CustomUserDetailsService
- [ ] Added BCryptPasswordEncoder bean
- [ ] Configured SecurityFilterChain with public/protected routes
- [ ] Updated UserService to use BCryptPasswordEncoder
- [ ] Created /api/auth/register endpoint
- [ ] Created /api/auth/login endpoint (basic, no JWT yet)
- [ ] Tested registration and login in Postman
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 23
**Topic:** JWT Authentication — tokens, generation, validation, filter chain
