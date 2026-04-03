# ☕ Day 21 — Week 3 Project: Blog API with Real Database

> **Week:** 3 of 4 (Week End Project) | **Phase:** Database + Real Backend
> **Date:** April 23, 2026
> **Estimated Time:** 6–7 hours (Big project day!)

---

## 🎯 Goal for Today
Build a complete **Blog API** from scratch combining everything from Week 3:
- Database (MySQL)
- JPA Entities with relationships
- Service layer with clean architecture
- Validation and exception handling
- Pagination and filtering

---

## 📋 Blog API Specification

### Entities:
- `User` (author)
- `Post` (blog post)
- `Comment` (on posts)
- `Tag` (categories)

### Endpoints:

**Users:** (already built)
```
POST /api/auth/register
POST /api/auth/login (just return user for now, JWT in Week 4)
GET  /api/users/{id}/profile
```

**Posts:**
```
GET    /api/posts              — paginated, filter by tag/author/status
GET    /api/posts/{id}         — post with comments + tags
GET    /api/posts/{id}/comments — comments for post
POST   /api/posts              — create (auth required — just pass userId for now)
PUT    /api/posts/{id}         — update (author only)
PATCH  /api/posts/{id}/publish — change to PUBLISHED
DELETE /api/posts/{id}         — delete (author or admin)
```

**Comments:**
```
POST   /api/posts/{postId}/comments   — add comment
DELETE /api/comments/{id}             — delete comment
```

**Tags:**
```
GET  /api/tags             — all tags
GET  /api/tags/{name}/posts — posts by tag (paginated)
```

---

## 🏗️ Project Structure

```
com.learning.blogapi/
├── entity/
│   ├── User.java
│   ├── Post.java
│   ├── Comment.java
│   └── Tag.java
├── repository/
│   ├── UserRepository.java
│   ├── PostRepository.java
│   ├── CommentRepository.java
│   └── TagRepository.java
├── service/
│   ├── UserService.java
│   ├── PostService.java
│   └── CommentService.java
├── controller/
│   ├── AuthController.java
│   ├── PostController.java
│   ├── CommentController.java
│   └── TagController.java
├── dto/ (request + response for each entity)
├── mapper/
├── exception/
└── config/
```

---

## 📝 Full Implementation

### Entities (refer to Day 17 for full entity code)

Post entity with all relationships:
```java
@Entity @Table(name = "posts")
public class Post {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, length = 200) private String title;
    @Column(columnDefinition = "TEXT") private String content;
    @Column(length = 20) private String status = "DRAFT";
    @Column(name = "created_at", updatable = false) private LocalDateTime createdAt;
    @Column(name = "updated_at") private LocalDateTime updatedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id") private User author;

    @OneToMany(mappedBy = "post", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Comment> comments = new ArrayList<>();

    @ManyToMany
    @JoinTable(name = "post_tags",
        joinColumns = @JoinColumn(name = "post_id"),
        inverseJoinColumns = @JoinColumn(name = "tag_id"))
    private Set<Tag> tags = new HashSet<>();

    @PrePersist protected void onCreate() { createdAt = updatedAt = LocalDateTime.now(); }
    @PreUpdate protected void onUpdate() { updatedAt = LocalDateTime.now(); }

    // All getters and setters...
}
```

---

### Post Repository

```java
public interface PostRepository extends JpaRepository<Post, Long>,
                                         JpaSpecificationExecutor<Post> {
    Page<Post> findByStatus(String status, Pageable pageable);
    Page<Post> findByAuthorId(Long authorId, Pageable pageable);

    @Query("SELECT p FROM Post p JOIN p.tags t WHERE t.name = :tagName AND p.status = 'PUBLISHED'")
    Page<Post> findPublishedByTag(@Param("tagName") String tagName, Pageable pageable);

    @Query("SELECT p FROM Post p WHERE p.status = 'PUBLISHED' ORDER BY p.createdAt DESC")
    Page<Post> findLatestPublished(Pageable pageable);
}
```

---

### PostService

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
            .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        Post post = new Post();
        post.setTitle(request.getTitle());
        post.setContent(request.getContent());
        post.setAuthor(author);

        if (request.getTagNames() != null) {
            for (String tagName : request.getTagNames()) {
                Tag tag = tagRepository.findByNameIgnoreCase(tagName)
                    .orElseGet(() -> tagRepository.save(new Tag(tagName.toLowerCase())));
                post.getTags().add(tag);
            }
        }

        return PostMapper.toResponse(postRepository.save(post));
    }

    @Transactional(readOnly = true)
    public PostDetailResponse getPostWithDetails(Long id) {
        Post post = postRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Post", id));
        return PostMapper.toDetailResponse(post);
    }

    @Transactional(readOnly = true)
    public PagedResponse<PostResponse> getPublishedPosts(int page, int size, String sortDir) {
        Sort sort = sortDir.equalsIgnoreCase("asc")
            ? Sort.by("createdAt").ascending()
            : Sort.by("createdAt").descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<Post> postPage = postRepository.findLatestPublished(pageable);
        List<PostResponse> content = postPage.getContent().stream()
            .map(PostMapper::toResponse).collect(Collectors.toList());
        return PagedResponse.of(postPage, content);
    }

    public PostResponse publishPost(Long postId, Long userId) {
        Post post = postRepository.findById(postId)
            .orElseThrow(() -> new ResourceNotFoundException("Post", postId));

        if (!post.getAuthor().getId().equals(userId)) {
            throw new BusinessException("FORBIDDEN", "Only the author can publish this post");
        }
        post.setStatus("PUBLISHED");
        return PostMapper.toResponse(postRepository.save(post));
    }

    public PostResponse updatePost(Long id, Long userId, CreatePostRequest request) {
        Post post = postRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Post", id));

        if (!post.getAuthor().getId().equals(userId)) {
            throw new BusinessException("FORBIDDEN", "Only the author can edit this post");
        }

        post.setTitle(request.getTitle());
        post.setContent(request.getContent());
        return PostMapper.toResponse(postRepository.save(post));
    }

    public void deletePost(Long id, Long userId, boolean isAdmin) {
        Post post = postRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Post", id));

        if (!isAdmin && !post.getAuthor().getId().equals(userId)) {
            throw new BusinessException("FORBIDDEN", "Cannot delete this post");
        }
        postRepository.delete(post);
    }
}
```

---

### PostController

```java
@RestController
@RequestMapping("/api/posts")
@CrossOrigin(origins = "*")
public class PostController {

    private final PostService postService;

    public PostController(PostService postService) {
        this.postService = postService;
    }

    @GetMapping
    public ResponseEntity<PagedResponse<PostResponse>> getPosts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "desc") String sortDir,
            @RequestParam(required = false) String tag) {

        if (tag != null) {
            return ResponseEntity.ok(postService.getPostsByTag(tag, page, size));
        }
        return ResponseEntity.ok(postService.getPublishedPosts(page, size, sortDir));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PostDetailResponse> getPost(@PathVariable Long id) {
        return ResponseEntity.ok(postService.getPostWithDetails(id));
    }

    @PostMapping
    public ResponseEntity<PostResponse> createPost(
            @Valid @RequestBody CreatePostRequest request,
            @RequestParam Long userId) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(postService.createPost(request, userId));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PostResponse> updatePost(
            @PathVariable Long id,
            @Valid @RequestBody CreatePostRequest request,
            @RequestParam Long userId) {
        return ResponseEntity.ok(postService.updatePost(id, userId, request));
    }

    @PatchMapping("/{id}/publish")
    public ResponseEntity<PostResponse> publish(
            @PathVariable Long id, @RequestParam Long userId) {
        return ResponseEntity.ok(postService.publishPost(id, userId));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePost(
            @PathVariable Long id,
            @RequestParam Long userId,
            @RequestParam(defaultValue = "false") boolean admin) {
        postService.deletePost(id, userId, admin);
        return ResponseEntity.noContent().build();
    }
}
```

---

### CommentService

```java
@Service
@Transactional
public class CommentService {

    private final CommentRepository commentRepository;
    private final PostRepository postRepository;
    private final UserRepository userRepository;

    public CommentService(CommentRepository commentRepository,
                          PostRepository postRepository,
                          UserRepository userRepository) {
        this.commentRepository = commentRepository;
        this.postRepository = postRepository;
        this.userRepository = userRepository;
    }

    public CommentResponse addComment(Long postId, Long userId, String content) {
        Post post = postRepository.findById(postId)
            .orElseThrow(() -> new ResourceNotFoundException("Post", postId));
        User commenter = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        if (!"PUBLISHED".equals(post.getStatus())) {
            throw new BusinessException("FORBIDDEN", "Cannot comment on unpublished post");
        }

        Comment comment = new Comment();
        comment.setContent(content);
        comment.setPost(post);
        comment.setCommenter(commenter);

        return CommentMapper.toResponse(commentRepository.save(comment));
    }

    public List<CommentResponse> getPostComments(Long postId) {
        return commentRepository.findByPostIdOrderByCreatedAtDesc(postId).stream()
            .map(CommentMapper::toResponse).collect(Collectors.toList());
    }

    public void deleteComment(Long id, Long userId) {
        Comment comment = commentRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Comment", id));
        if (!comment.getCommenter().getId().equals(userId)) {
            throw new BusinessException("FORBIDDEN", "Cannot delete this comment");
        }
        commentRepository.delete(comment);
    }
}
```

---

## ✅ Week 3 Summary

Built this week:
1. **DB-connected User API** (Days 15-16) — JPA + real MySQL
2. **Relations** (Day 17) — OneToMany, ManyToOne, ManyToMany
3. **Clean architecture** (Day 18) — Service/Repository separation
4. **Validation** (Day 19) — @Valid + exception handling
5. **Pagination** (Day 20) — Pageable, PagedResponse
6. **Blog API** (Day 21) — Full project combining all of the above

---

## 🔮 Tomorrow: Day 22
**Topic:** Spring Security basics — authentication concepts, adding security to your app
Week 4 begins! The exciting part — securing your APIs.
