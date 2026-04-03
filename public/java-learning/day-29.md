# ☕ Day 29 — Final Project: Part 2 (Posts, Comments, Search, Votes)

> **Week:** 4 of 4 (Final Project) | **Phase:** Production Build
> **Date:** May 1, 2026
> **Estimated Time:** 6–8 hours

---

## 🎯 Goal for Today
Complete the DevConnect API with Post CRUD, Comments, Tag system, Bookmark, and Votes. Full end-to-end working backend.

---

## 💻 Build Today: All Remaining Features

### 1. Post Entity (with Vote count + Comment count)

```java
@Entity
@Table(name = "posts")
public class Post {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 300)
    private String title;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String content;

    @Column(name = "post_type", length = 20)
    private String postType = "ARTICLE"; // ARTICLE, QUESTION

    @Column(length = 20)
    private String status = "PUBLISHED";

    @Column(name = "view_count")
    private int viewCount = 0;

    @Column(name = "vote_count")
    private int voteCount = 0;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User author;

    @OneToMany(mappedBy = "post", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Comment> comments = new ArrayList<>();

    @ManyToMany
    @JoinTable(name = "post_tags",
        joinColumns = @JoinColumn(name = "post_id"),
        inverseJoinColumns = @JoinColumn(name = "tag_id"))
    private Set<Tag> tags = new HashSet<>();

    @OneToMany(mappedBy = "post", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Vote> votes = new ArrayList<>();

    @PrePersist void onCreate() { createdAt = updatedAt = LocalDateTime.now(); }
    @PreUpdate void onUpdate() { updatedAt = LocalDateTime.now(); }

    // Getters and setters omitted for brevity (follow pattern from previous days)
}
```

---

### 2. Post Repository with Search

```java
public interface PostRepository extends JpaRepository<Post, Long>,
                                         JpaSpecificationExecutor<Post> {

    Page<Post> findByStatus(String status, Pageable pageable);
    Page<Post> findByAuthorId(Long authorId, Pageable pageable);

    @Query("SELECT p FROM Post p WHERE p.status = 'PUBLISHED' ORDER BY p.voteCount DESC")
    Page<Post> findTopPosts(Pageable pageable);

    @Query("SELECT p FROM Post p WHERE " +
           "(LOWER(p.title) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(p.content) LIKE LOWER(CONCAT('%', :q, '%'))) " +
           "AND p.status = 'PUBLISHED' ORDER BY p.createdAt DESC")
    Page<Post> search(@Param("q") String query, Pageable pageable);

    @Query("SELECT p FROM Post p JOIN p.tags t WHERE t.name = :tag AND p.status = 'PUBLISHED'")
    Page<Post> findByTag(@Param("tag") String tag, Pageable pageable);

    @Modifying
    @Query("UPDATE Post p SET p.viewCount = p.viewCount + 1 WHERE p.id = :id")
    void incrementViewCount(@Param("id") Long id);

    @Modifying
    @Query("UPDATE Post p SET p.voteCount = p.voteCount + :delta WHERE p.id = :id")
    void updateVoteCount(@Param("id") Long id, @Param("delta") int delta);
}
```

---

### 3. PostService

```java
@Service
@Transactional
public class PostService {

    private final PostRepository postRepository;
    private final UserRepository userRepository;
    private final TagRepository tagRepository;
    private final VoteRepository voteRepository;
    private final BookmarkRepository bookmarkRepository;

    public PostService(PostRepository postRepository, UserRepository userRepository,
                       TagRepository tagRepository, VoteRepository voteRepository,
                       BookmarkRepository bookmarkRepository) {
        this.postRepository = postRepository;
        this.userRepository = userRepository;
        this.tagRepository = tagRepository;
        this.voteRepository = voteRepository;
        this.bookmarkRepository = bookmarkRepository;
    }

    public PostResponse createPost(CreatePostRequest request, Long userId) {
        User author = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        Post post = new Post();
        post.setTitle(request.getTitle());
        post.setContent(request.getContent());
        post.setPostType(request.getPostType() != null ? request.getPostType() : "ARTICLE");
        post.setAuthor(author);

        if (request.getTagNames() != null && !request.getTagNames().isEmpty()) {
            request.getTagNames().stream()
                .map(String::toLowerCase)
                .forEach(name -> {
                    Tag tag = tagRepository.findByName(name)
                        .orElseGet(() -> tagRepository.save(new Tag(name)));
                    post.getTags().add(tag);
                });
        }

        Post saved = postRepository.save(post);
        return PostMapper.toResponse(saved, false, false);
    }

    @Transactional
    public PostDetailResponse getPost(Long id, Long viewerId) {
        Post post = postRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Post", id));

        postRepository.incrementViewCount(id); // increment views

        boolean isBookmarked = viewerId != null &&
            bookmarkRepository.existsByUserIdAndPostId(viewerId, id);
        boolean isVoted = viewerId != null &&
            voteRepository.existsByUserIdAndPostId(viewerId, id);

        return PostMapper.toDetailResponse(post, isBookmarked, isVoted);
    }

    @Transactional(readOnly = true)
    public PagedResponse<PostResponse> getPosts(int page, int size, String sort,
                                                String tag, String search, Long viewerId) {
        Pageable pageable = buildPageable(page, size, sort);
        Page<Post> postPage;

        if (search != null && !search.isBlank()) {
            postPage = postRepository.search(search, pageable);
        } else if (tag != null && !tag.isBlank()) {
            postPage = postRepository.findByTag(tag, pageable);
        } else if ("top".equals(sort)) {
            postPage = postRepository.findTopPosts(pageable);
        } else {
            postPage = postRepository.findByStatus("PUBLISHED", pageable);
        }

        List<PostResponse> content = postPage.getContent().stream()
            .map(p -> PostMapper.toResponse(p, false, false))
            .collect(Collectors.toList());

        return PagedResponse.of(postPage, content);
    }

    public PostResponse updatePost(Long postId, Long userId, UpdatePostRequest request) {
        Post post = postRepository.findById(postId)
            .orElseThrow(() -> new ResourceNotFoundException("Post", postId));

        if (!post.getAuthor().getId().equals(userId)) {
            throw new BusinessException("FORBIDDEN", "Only author can edit");
        }

        if (request.getTitle() != null) post.setTitle(request.getTitle());
        if (request.getContent() != null) post.setContent(request.getContent());

        return PostMapper.toResponse(postRepository.save(post), false, false);
    }

    public VoteResponse votePost(Long postId, Long userId, String voteType) {
        Post post = postRepository.findById(postId)
            .orElseThrow(() -> new ResourceNotFoundException("Post", postId));

        if (post.getAuthor().getId().equals(userId)) {
            throw new BusinessException("SELF_VOTE", "Cannot vote on your own post");
        }

        User voter = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        // Check existing vote
        Optional<Vote> existingVote = voteRepository.findByUserIdAndPostId(userId, postId);

        if (existingVote.isPresent()) {
            Vote vote = existingVote.get();
            if (vote.getVoteType().equals(voteType)) {
                // Remove vote (toggle)
                voteRepository.delete(vote);
                int delta = "UP".equals(voteType) ? -1 : 1;
                postRepository.updateVoteCount(postId, delta);
                return new VoteResponse(post.getVoteCount() + delta, "REMOVED");
            } else {
                // Change vote direction
                vote.setVoteType(voteType);
                voteRepository.save(vote);
                int delta = "UP".equals(voteType) ? 2 : -2;
                postRepository.updateVoteCount(postId, delta);
                return new VoteResponse(post.getVoteCount() + delta, "CHANGED");
            }
        }

        // New vote
        Vote vote = new Vote();
        vote.setUser(voter);
        vote.setPost(post);
        vote.setVoteType(voteType);
        voteRepository.save(vote);
        int delta = "UP".equals(voteType) ? 1 : -1;
        postRepository.updateVoteCount(postId, delta);

        return new VoteResponse(post.getVoteCount() + delta, "ADDED");
    }

    public void bookmarkPost(Long postId, Long userId) {
        Post post = postRepository.findById(postId)
            .orElseThrow(() -> new ResourceNotFoundException("Post", postId));
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        if (bookmarkRepository.existsByUserIdAndPostId(userId, postId)) {
            bookmarkRepository.deleteByUserIdAndPostId(userId, postId);
        } else {
            Bookmark bookmark = new Bookmark();
            bookmark.setUser(user);
            bookmark.setPost(post);
            bookmarkRepository.save(bookmark);
        }
    }

    public void deletePost(Long postId, Long userId, boolean isAdmin) {
        Post post = postRepository.findById(postId)
            .orElseThrow(() -> new ResourceNotFoundException("Post", postId));

        if (!isAdmin && !post.getAuthor().getId().equals(userId)) {
            throw new BusinessException("FORBIDDEN", "Cannot delete this post");
        }
        postRepository.delete(post);
    }

    private Pageable buildPageable(int page, int size, String sort) {
        Sort sortOrder = switch (sort != null ? sort : "new") {
            case "top" -> Sort.by("voteCount").descending();
            case "views" -> Sort.by("viewCount").descending();
            default -> Sort.by("createdAt").descending();
        };
        return PageRequest.of(page, Math.min(size, 50), sortOrder);
    }
}
```

---

### 4. Post Controller

```java
@RestController
@RequestMapping("/api/posts")
@Tag(name = "Posts", description = "Post CRUD, voting, bookmarking")
public class PostController {

    private final PostService postService;

    @GetMapping
    public ResponseEntity<PagedResponse<PostResponse>> getPosts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "new") String sort,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) String search,
            Authentication auth) {
        Long viewerId = auth != null ? ((UserPrincipal) auth.getPrincipal()).getId() : null;
        return ResponseEntity.ok(postService.getPosts(page, size, sort, tag, search, viewerId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PostDetailResponse> getPost(
            @PathVariable Long id, Authentication auth) {
        Long viewerId = auth != null ? ((UserPrincipal) auth.getPrincipal()).getId() : null;
        return ResponseEntity.ok(postService.getPost(id, viewerId));
    }

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PostResponse> create(
            @Valid @RequestBody CreatePostRequest request, Authentication auth) {
        Long userId = ((UserPrincipal) auth.getPrincipal()).getId();
        return ResponseEntity.status(HttpStatus.CREATED).body(postService.createPost(request, userId));
    }

    @PutMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<PostResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody UpdatePostRequest request, Authentication auth) {
        Long userId = ((UserPrincipal) auth.getPrincipal()).getId();
        return ResponseEntity.ok(postService.updatePost(id, userId, request));
    }

    @PostMapping("/{id}/vote")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<VoteResponse> vote(
            @PathVariable Long id,
            @RequestParam String type,
            Authentication auth) {
        Long userId = ((UserPrincipal) auth.getPrincipal()).getId();
        return ResponseEntity.ok(postService.votePost(id, userId, type.toUpperCase()));
    }

    @PostMapping("/{id}/bookmark")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> bookmark(@PathVariable Long id, Authentication auth) {
        Long userId = ((UserPrincipal) auth.getPrincipal()).getId();
        postService.bookmarkPost(id, userId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication auth) {
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        boolean isAdmin = principal.getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        postService.deletePost(id, principal.getId(), isAdmin);
        return ResponseEntity.noContent().build();
    }
}
```

---

## ✅ Day 29 Checklist

- [ ] Post entity with all fields
- [ ] PostRepository with search, filter, top queries
- [ ] PostService with full CRUD
- [ ] Voting system (up/down, toggle)
- [ ] Bookmark system (toggle)
- [ ] View count increment on get
- [ ] PostController with all endpoints
- [ ] CommentController (add, delete)
- [ ] All Postman tests passing
- [ ] Docker build working
- [ ] Pushed with commit "Day 29: Posts + voting + bookmarks"

---

## 🔮 Tomorrow: Day 30
**Topic:** Polish, README, GitHub push, explain your project — Final day!
