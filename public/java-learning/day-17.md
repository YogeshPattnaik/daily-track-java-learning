# ☕ Day 17 — Entity Relationships: @OneToMany, @ManyToOne, @ManyToMany

> **Week:** 3 of 4 | **Phase:** Database + Real Backend
> **Date:** April 19, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Learn to model real-world relationships between entities. By end of day, you'll have a User-Post-Comment system with proper DB relationships.

---

## 🌅 Morning Block — Relationships Theory (1.5 hrs)

### Types of Relationships

| Type | Example |
|------|---------|
| One-to-One | User ↔ Profile |
| One-to-Many | User → Posts (one user, many posts) |
| Many-to-One | Post → User (many posts, one author) |
| Many-to-Many | Post ↔ Tag (a post has many tags, a tag has many posts) |

### Database Side:
```sql
-- One-to-Many: posts has a foreign key to users
CREATE TABLE users (id BIGINT PRIMARY KEY, name VARCHAR(100));
CREATE TABLE posts (id BIGINT PRIMARY KEY, title VARCHAR(200), user_id BIGINT, FOREIGN KEY (user_id) REFERENCES users(id));

-- Many-to-Many: junction table
CREATE TABLE posts (id BIGINT PRIMARY KEY, title VARCHAR(200));
CREATE TABLE tags (id BIGINT PRIMARY KEY, name VARCHAR(50));
CREATE TABLE post_tags (post_id BIGINT, tag_id BIGINT, PRIMARY KEY (post_id, tag_id));
```

---

### FetchType: LAZY vs EAGER

```java
// LAZY (default for collections) — loads related data only when accessed
@OneToMany(fetch = FetchType.LAZY)
private List<Post> posts; // NOT loaded until you call user.getPosts()

// EAGER — always loads with parent
@ManyToOne(fetch = FetchType.EAGER)
private User author; // ALWAYS loaded with the Post
```

> Use LAZY by default — prevents loading thousands of records unnecessarily.

---

## 💻 Main Block — Blog System Relationships (3.5 hrs)

### Step 1: User Entity (Parent in One-to-Many)

```java
@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Column(length = 20)
    private String role = "USER";

    // One User → Many Posts
    @OneToMany(mappedBy = "author", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<Post> posts = new ArrayList<>();

    // Getters, setters...
    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public List<Post> getPosts() { return posts; }

    public void setName(String name) { this.name = name; }
    public void setEmail(String email) { this.email = email; }
    public void setPassword(String password) { this.password = password; }
    public void setRole(String role) { this.role = role; }

    // Helper method to add a post
    public void addPost(Post post) {
        posts.add(post);
        post.setAuthor(this);
    }
}
```

---

### Step 2: Post Entity (Child in One-to-Many, Parent in One-to-Many for Comments)

```java
@Entity
@Table(name = "posts")
public class Post {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT") // TEXT type for long content
    private String content;

    @Column(length = 20)
    private String status = "DRAFT"; // DRAFT, PUBLISHED

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    // Many Posts → One User (foreign key: user_id in posts table)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false) // the FK column name
    private User author;

    // One Post → Many Comments
    @OneToMany(mappedBy = "post", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Comment> comments = new ArrayList<>();

    // Many Posts ↔ Many Tags
    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
        name = "post_tags",                              // junction table
        joinColumns = @JoinColumn(name = "post_id"),     // FK to this entity
        inverseJoinColumns = @JoinColumn(name = "tag_id") // FK to the other entity
    )
    private Set<Tag> tags = new HashSet<>();

    @PrePersist
    protected void onCreate() { this.createdAt = LocalDateTime.now(); }

    // Getters
    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getContent() { return content; }
    public String getStatus() { return status; }
    public User getAuthor() { return author; }
    public List<Comment> getComments() { return comments; }
    public Set<Tag> getTags() { return tags; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    // Setters
    public void setTitle(String title) { this.title = title; }
    public void setContent(String content) { this.content = content; }
    public void setStatus(String status) { this.status = status; }
    public void setAuthor(User author) { this.author = author; }

    // Helpers
    public void addTag(Tag tag) { tags.add(tag); tag.getPosts().add(this); }
    public void removeTag(Tag tag) { tags.remove(tag); tag.getPosts().remove(this); }
    public void addComment(Comment comment) { comments.add(comment); comment.setPost(this); }
}
```

---

### Step 3: Comment Entity

```java
@Entity
@Table(name = "comments")
public class Comment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String content;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "post_id", nullable = false)
    private Post post;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User commenter;

    @PrePersist
    protected void onCreate() { this.createdAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public String getContent() { return content; }
    public Post getPost() { return post; }
    public User getCommenter() { return commenter; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setContent(String content) { this.content = content; }
    public void setPost(Post post) { this.post = post; }
    public void setCommenter(User commenter) { this.commenter = commenter; }
}
```

---

### Step 4: Tag Entity

```java
@Entity
@Table(name = "tags")
public class Tag {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false, length = 50)
    private String name;

    @ManyToMany(mappedBy = "tags") // mappedBy = the field in Post that owns the relationship
    private Set<Post> posts = new HashSet<>();

    public Tag() {}
    public Tag(String name) { this.name = name; }

    public Long getId() { return id; }
    public String getName() { return name; }
    public Set<Post> getPosts() { return posts; }
    public void setName(String name) { this.name = name; }
}
```

---

### Step 5: Repositories

```java
public interface PostRepository extends JpaRepository<Post, Long> {
    List<Post> findByAuthorId(Long userId);
    List<Post> findByStatus(String status);
    List<Post> findByTitleContaining(String keyword);

    @Query("SELECT p FROM Post p WHERE p.author.id = :userId ORDER BY p.createdAt DESC")
    List<Post> findPostsByUserSortedByDate(@Param("userId") Long userId);

    @Query("SELECT p FROM Post p JOIN p.tags t WHERE t.name = :tagName")
    List<Post> findByTagName(@Param("tagName") String tagName);
}

public interface CommentRepository extends JpaRepository<Comment, Long> {
    List<Comment> findByPostId(Long postId);
    long countByPostId(Long postId);
    void deleteByPostId(Long postId);
}

public interface TagRepository extends JpaRepository<Tag, Long> {
    Optional<Tag> findByName(String name);
    boolean existsByName(String name);
}
```

---

### Step 6: Post Service (with Relationships)

```java
@Service
@Transactional
public class PostService {

    private final PostRepository postRepository;
    private final UserRepository userRepository;
    private final TagRepository tagRepository;

    public PostService(PostRepository postRepository, UserRepository userRepository,
                       TagRepository tagRepository) {
        this.postRepository = postRepository;
        this.userRepository = userRepository;
        this.tagRepository = tagRepository;
    }

    public PostResponse createPost(CreatePostRequest request, Long userId) {
        User author = userRepository.findById(userId)
            .orElseThrow(() -> new RuntimeException("User not found: " + userId));

        Post post = new Post();
        post.setTitle(request.getTitle());
        post.setContent(request.getContent());
        post.setAuthor(author);

        // Assign tags
        if (request.getTagNames() != null) {
            for (String tagName : request.getTagNames()) {
                Tag tag = tagRepository.findByName(tagName)
                    .orElseGet(() -> tagRepository.save(new Tag(tagName)));
                post.addTag(tag);
            }
        }

        Post saved = postRepository.save(post);
        return PostMapper.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public PostResponse getPostById(Long id) {
        Post post = postRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Post not found: " + id));
        return PostMapper.toResponse(post);
    }

    @Transactional(readOnly = true)
    public List<PostResponse> getPostsByUser(Long userId) {
        return postRepository.findPostsByUserSortedByDate(userId).stream()
            .map(PostMapper::toResponse)
            .collect(Collectors.toList());
    }

    public CommentResponse addComment(Long postId, Long userId, String content) {
        Post post = postRepository.findById(postId)
            .orElseThrow(() -> new RuntimeException("Post not found"));
        User commenter = userRepository.findById(userId)
            .orElseThrow(() -> new RuntimeException("User not found"));

        Comment comment = new Comment();
        comment.setContent(content);
        comment.setPost(post);
        comment.setCommenter(commenter);
        post.addComment(comment);

        postRepository.save(post);
        return CommentMapper.toResponse(comment);
    }

    public void deletePost(Long id) {
        Post post = postRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Post not found"));
        postRepository.delete(post); // cascade deletes comments too!
    }
}
```

---

### Step 7: DTOs (avoid circular references!)

The #1 issue with relationships is **circular JSON serialization**:
`User → Post → User → Post → ...` = stack overflow!

```java
// PostResponse — only include author info, NOT full author object
public class PostResponse {
    private Long id;
    private String title;
    private String content;
    private String status;
    private String createdAt;
    private String authorName;   // just name, not full User object!
    private Long authorId;
    private List<String> tagNames;
    private int commentCount;    // just count, not full list!
}

// PostMapper
public static PostResponse toResponse(Post post) {
    PostResponse r = new PostResponse();
    r.setId(post.getId());
    r.setTitle(post.getTitle());
    r.setContent(post.getContent());
    r.setStatus(post.getStatus());
    r.setCreatedAt(post.getCreatedAt().toString());
    r.setAuthorId(post.getAuthor().getId());
    r.setAuthorName(post.getAuthor().getName());
    r.setTagNames(post.getTags().stream().map(Tag::getName).collect(Collectors.toList()));
    r.setCommentCount(post.getComments().size());
    return r;
}
```

---

## ✅ Day 17 Checklist

- [ ] Understand @OneToMany and @ManyToOne
- [ ] Understand LAZY vs EAGER fetching
- [ ] Created User-Post-Comment relationships
- [ ] Created @ManyToMany for Post-Tag
- [ ] Understand `cascade` types
- [ ] Understand `orphanRemoval = true`
- [ ] Understand `mappedBy` (non-owning side)
- [ ] Avoided circular JSON with proper DTOs
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 18
**Topic:** Service Layer patterns, DTO mapping, clean architecture
