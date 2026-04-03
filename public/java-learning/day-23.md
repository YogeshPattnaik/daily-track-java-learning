# ☕ Day 23 — JWT Authentication: Tokens & Secure APIs

> **Week:** 4 of 4 | **Phase:** Advanced + Production
> **Date:** April 25, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Implement complete JWT authentication — login returns a token, protected APIs require the token. This is exactly how your React apps authenticate!

---

## 🌅 Morning Block — JWT Theory (1.5 hrs)

### What is JWT?

JWT (JSON Web Token) is a compact, self-contained token:
```
eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhbGljZUBleGFtcGxlLmNvbSIsInJvbGUiOiJBRE1JTiIsImlhdCI6MTcxMjMzMjAwMCwiZXhwIjoxNzEyNDE4NDAwfQ.abc123signature

[HEADER].[PAYLOAD].[SIGNATURE]
```

Decoded payload:
```json
{
    "sub": "alice@example.com",
    "role": "ADMIN",
    "iat": 1712332000,
    "exp": 1712418400
}
```

### JWT Flow
```
1. POST /api/auth/login { email, password }
2. Server verifies credentials → generates JWT
3. Server returns { token: "eyJ..." }
4. Client stores token (localStorage/cookie)
5. Client sends token in every request:
   Authorization: Bearer eyJ...
6. Server validates token → allows/denies
```

This is EXACTLY what your React apps consume!

---

## 💻 Main Block — Implement JWT (3.5 hrs)

### Step 1: Add JWT Dependency

```xml
<dependency>
    <groupId>io.jsonwebtoken</groupId>
    <artifactId>jjwt-api</artifactId>
    <version>0.11.5</version>
</dependency>
<dependency>
    <groupId>io.jsonwebtoken</groupId>
    <artifactId>jjwt-impl</artifactId>
    <version>0.11.5</version>
    <scope>runtime</scope>
</dependency>
<dependency>
    <groupId>io.jsonwebtoken</groupId>
    <artifactId>jjwt-jackson</artifactId>
    <version>0.11.5</version>
    <scope>runtime</scope>
</dependency>
```

---

### Step 2: JWT Configuration

```properties
# application.properties
jwt.secret=myVerySecretKeyThatIsAtLeast256BitsLongForHS256AlgorithmSecurity2026
jwt.expiration=86400000
# 86400000 ms = 24 hours
```

---

### Step 3: JwtService (Token generation + validation)

```java
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.security.Key;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Function;

@Service
public class JwtService {

    @Value("${jwt.secret}")
    private String secretKey;

    @Value("${jwt.expiration}")
    private long expirationMs;

    // Generate token from UserDetails
    public String generateToken(UserPrincipal userPrincipal) {
        Map<String, Object> claims = new HashMap<>();
        claims.put("role", userPrincipal.getRole());
        claims.put("name", userPrincipal.getName());
        claims.put("userId", userPrincipal.getId());

        return Jwts.builder()
            .setClaims(claims)
            .setSubject(userPrincipal.getEmail()) // email as subject
            .setIssuedAt(new Date())
            .setExpiration(new Date(System.currentTimeMillis() + expirationMs))
            .signWith(getSigningKey(), SignatureAlgorithm.HS256)
            .compact();
    }

    // Extract email from token
    public String extractEmail(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    // Extract any claim
    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        final Claims claims = extractAllClaims(token);
        return claimsResolver.apply(claims);
    }

    // Validate token
    public boolean validateToken(String token, UserDetails userDetails) {
        try {
            final String email = extractEmail(token);
            return email.equals(userDetails.getUsername()) && !isTokenExpired(token);
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    // Check expiry
    public boolean isTokenExpired(String token) {
        return extractClaim(token, Claims::getExpiration).before(new Date());
    }

    // Get expiration date
    public Date getTokenExpiration(String token) {
        return extractClaim(token, Claims::getExpiration);
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parserBuilder()
            .setSigningKey(getSigningKey())
            .build()
            .parseClaimsJws(token)
            .getBody();
    }

    private Key getSigningKey() {
        byte[] keyBytes = secretKey.getBytes();
        return Keys.hmacShaKeyFor(keyBytes);
    }
}
```

---

### Step 4: JWT Authentication Filter

```java
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;

    public JwtAuthenticationFilter(JwtService jwtService,
                                   CustomUserDetailsService userDetailsService) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        // 1. Get Authorization header
        final String authHeader = request.getHeader("Authorization");

        // 2. Check if it starts with "Bearer "
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response); // pass through without auth
            return;
        }

        // 3. Extract token (remove "Bearer " prefix)
        final String jwt = authHeader.substring(7);

        try {
            // 4. Extract email from token
            final String email = jwtService.extractEmail(jwt);

            // 5. If email found and no existing auth in context
            if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                // 6. Load user from DB
                UserDetails userDetails = userDetailsService.loadUserByUsername(email);

                // 7. Validate token
                if (jwtService.validateToken(jwt, userDetails)) {
                    // 8. Set authentication in Security Context
                    UsernamePasswordAuthenticationToken authToken =
                        new UsernamePasswordAuthenticationToken(
                            userDetails, null, userDetails.getAuthorities()
                        );
                    authToken.setDetails(
                        new WebAuthenticationDetailsSource().buildDetails(request)
                    );
                    SecurityContextHolder.getContext().setAuthentication(authToken);
                }
            }
        } catch (JwtException e) {
            // Invalid token — just don't set auth, request will be rejected
        }

        filterChain.doFilter(request, response);
    }
}
```

---

### Step 5: Update Security Config to Use JWT Filter

```java
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtFilter;
    private final CustomUserDetailsService userDetailsService;

    public SecurityConfig(JwtAuthenticationFilter jwtFilter,
                          CustomUserDetailsService userDetailsService) {
        this.jwtFilter = jwtFilter;
        this.userDetailsService = userDetailsService;
    }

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
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.and())
            .sessionManagement(sm -> sm
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/posts/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/tags/**").permitAll()
                .requestMatchers("/actuator/**").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated()
            )
            // Add JWT filter before username/password filter
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
```

---

### Step 6: Auth Controller with JWT

```java
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;

    public AuthController(AuthenticationManager authenticationManager,
                          UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          JwtService jwtService,
                          CustomUserDetailsService userDetailsService) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody CreateUserRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BusinessException("DUPLICATE_EMAIL", "Email already registered");
        }

        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole("USER");

        User saved = userRepository.save(user);
        UserPrincipal principal = new UserPrincipal(saved);
        String token = jwtService.generateToken(principal);

        return ResponseEntity.status(HttpStatus.CREATED).body(new AuthResponse(
            token, saved.getId(), saved.getName(), saved.getEmail(), saved.getRole()
        ));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest request) {
        // This throws AuthenticationException if invalid
        Authentication auth = authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
        );

        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        String token = jwtService.generateToken(principal);

        return ResponseEntity.ok(new AuthResponse(
            token, principal.getId(), principal.getName(),
            principal.getEmail(), principal.getRole()
        ));
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser(Authentication auth) {
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        User user = userRepository.findById(principal.getId())
            .orElseThrow(() -> new RuntimeException("User not found"));
        return ResponseEntity.ok(UserMapper.toResponse(user));
    }
}

// AuthResponse.java
public class AuthResponse {
    private String token;
    private String tokenType = "Bearer";
    private Long userId;
    private String name;
    private String email;
    private String role;

    public AuthResponse(String token, Long userId, String name, String email, String role) {
        this.token = token; this.userId = userId; this.name = name;
        this.email = email; this.role = role;
    }
    // All getters...
}
```

---

### Step 7: Test JWT Flow in Postman

```
1. Register:
POST /api/auth/register
{ "name": "Alice", "email": "alice@example.com", "password": "password123" }

2. Login:
POST /api/auth/login
{ "email": "alice@example.com", "password": "password123" }
→ Copy the token from response

3. Use token in header:
GET /api/users
Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...

4. Try without token:
GET /api/users
→ 403 Forbidden

5. Invalid token:
Authorization: Bearer invalidtoken
→ 403 Forbidden
```

---

## ✅ Day 23 Checklist

- [ ] Added JJWT dependency
- [ ] Configured jwt.secret and jwt.expiration
- [ ] Created JwtService (generate + validate)
- [ ] Created JwtAuthenticationFilter
- [ ] Updated SecurityConfig to use JWT filter
- [ ] Updated AuthController to return JWT token
- [ ] /api/auth/register returns token
- [ ] /api/auth/login returns token
- [ ] Protected routes require Bearer token
- [ ] /api/auth/me returns current user
- [ ] Tested full JWT flow in Postman
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 24
**Topic:** Role-based access control — @PreAuthorize, protecting by role
