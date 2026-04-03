# ☕ Day 13 — Full CRUD API (In-Memory)

> **Week:** 2 of 4 | **Phase:** Spring Boot Core
> **Date:** April 15, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Build a complete, professional-quality CRUD REST API for a **Product Catalog** — combining everything from Week 2 into one clean project. This is prep for Day 14's mini project.

---

## 💻 Build: Product Catalog API

### Project Structure:
```
com.learning.productapi/
├── controller/ProductController.java
├── service/
│   ├── ProductService.java (interface)
│   └── ProductServiceImpl.java
├── repository/
│   ├── ProductRepository.java (interface)
│   └── InMemoryProductRepository.java
├── model/Product.java
├── dto/
│   ├── request/CreateProductRequest.java
│   ├── request/UpdateProductRequest.java
│   └── response/ProductResponse.java
├── mapper/ProductMapper.java
├── exception/
│   ├── ProductNotFoundException.java
│   └── GlobalExceptionHandler.java
└── config/AppProperties.java
```

---

### Product Model

```java
package com.learning.productapi.model;

public class Product {
    private int id;
    private String name;
    private String description;
    private double price;
    private int stock;
    private String category;
    private boolean available;

    public Product() {}

    public Product(int id, String name, double price, int stock, String category) {
        this.id = id;
        this.name = name;
        this.price = price;
        this.stock = stock;
        this.category = category;
        this.available = stock > 0;
    }

    // All getters and setters
    public int getId() { return id; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public double getPrice() { return price; }
    public int getStock() { return stock; }
    public String getCategory() { return category; }
    public boolean isAvailable() { return available; }

    public void setId(int id) { this.id = id; }
    public void setName(String name) { this.name = name; }
    public void setDescription(String description) { this.description = description; }
    public void setPrice(double price) { this.price = price; }
    public void setStock(int stock) {
        this.stock = stock;
        this.available = stock > 0;
    }
    public void setCategory(String category) { this.category = category; }
    public void setAvailable(boolean available) { this.available = available; }
}
```

---

### DTOs

```java
// CreateProductRequest.java
public class CreateProductRequest {
    private String name;
    private String description;
    private double price;
    private int stock;
    private String category;

    // Getters and setters...
    public String getName() { return name; }
    public void setName(String n) { this.name = n; }
    public String getDescription() { return description; }
    public void setDescription(String d) { this.description = d; }
    public double getPrice() { return price; }
    public void setPrice(double p) { this.price = p; }
    public int getStock() { return stock; }
    public void setStock(int s) { this.stock = s; }
    public String getCategory() { return category; }
    public void setCategory(String c) { this.category = c; }
}

// ProductResponse.java
public class ProductResponse {
    private int id;
    private String name;
    private String description;
    private double price;
    private int stock;
    private String category;
    private boolean available;

    public ProductResponse(int id, String name, String description,
                           double price, int stock, String category, boolean available) {
        this.id = id; this.name = name; this.description = description;
        this.price = price; this.stock = stock; this.category = category;
        this.available = available;
    }

    public int getId() { return id; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public double getPrice() { return price; }
    public int getStock() { return stock; }
    public String getCategory() { return category; }
    public boolean isAvailable() { return available; }
}
```

---

### Global Exception Handler

```java
package com.learning.productapi.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestControllerAdvice // handles exceptions globally across all controllers
public class GlobalExceptionHandler {

    @ExceptionHandler(ProductNotFoundException.class)
    public ResponseEntity<Map<String, Object>> handleNotFound(ProductNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
            .body(Map.of(
                "success", false,
                "error", "NOT_FOUND",
                "message", ex.getMessage()
            ));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleBadRequest(IllegalArgumentException ex) {
        return ResponseEntity.badRequest()
            .body(Map.of(
                "success", false,
                "error", "BAD_REQUEST",
                "message", ex.getMessage()
            ));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleGeneral(Exception ex) {
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(Map.of(
                "success", false,
                "error", "INTERNAL_ERROR",
                "message", "An unexpected error occurred"
            ));
    }
}

// ProductNotFoundException.java
public class ProductNotFoundException extends RuntimeException {
    public ProductNotFoundException(int id) {
        super("Product not found with id: " + id);
    }
    public ProductNotFoundException(String message) {
        super(message);
    }
}
```

---

### Complete Service Implementation

```java
@Service
public class ProductServiceImpl implements ProductService {

    private static final Logger log = LoggerFactory.getLogger(ProductServiceImpl.class);

    private final ProductRepository repository;

    public ProductServiceImpl(ProductRepository repository) {
        this.repository = repository;
    }

    @Override
    public ProductResponse createProduct(CreateProductRequest request) {
        validateCreateRequest(request);

        Product product = new Product();
        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setStock(request.getStock());
        product.setCategory(request.getCategory());

        Product saved = repository.save(product);
        log.info("Product created: id={}, name={}", saved.getId(), saved.getName());
        return ProductMapper.toResponse(saved);
    }

    @Override
    public ProductResponse getProductById(int id) {
        Product product = repository.findById(id)
            .orElseThrow(() -> new ProductNotFoundException(id));
        return ProductMapper.toResponse(product);
    }

    @Override
    public List<ProductResponse> getAllProducts() {
        return repository.findAll().stream()
            .map(ProductMapper::toResponse)
            .collect(Collectors.toList());
    }

    @Override
    public List<ProductResponse> getProductsByCategory(String category) {
        return repository.findByCategory(category).stream()
            .map(ProductMapper::toResponse)
            .collect(Collectors.toList());
    }

    @Override
    public List<ProductResponse> getAvailableProducts() {
        return repository.findAll().stream()
            .filter(Product::isAvailable)
            .map(ProductMapper::toResponse)
            .collect(Collectors.toList());
    }

    @Override
    public ProductResponse updateProduct(int id, CreateProductRequest request) {
        Product product = repository.findById(id)
            .orElseThrow(() -> new ProductNotFoundException(id));

        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setStock(request.getStock());
        product.setCategory(request.getCategory());

        Product updated = repository.save(product);
        return ProductMapper.toResponse(updated);
    }

    @Override
    public void deleteProduct(int id) {
        if (!repository.existsById(id)) {
            throw new ProductNotFoundException(id);
        }
        repository.delete(id);
        log.info("Product deleted: id={}", id);
    }

    @Override
    public ProductResponse updateStock(int id, int quantity) {
        Product product = repository.findById(id)
            .orElseThrow(() -> new ProductNotFoundException(id));

        int newStock = product.getStock() + quantity;
        if (newStock < 0) {
            throw new IllegalArgumentException("Insufficient stock. Current: "
                + product.getStock() + ", Requested: " + Math.abs(quantity));
        }
        product.setStock(newStock);
        return ProductMapper.toResponse(repository.save(product));
    }

    private void validateCreateRequest(CreateProductRequest request) {
        if (request.getName() == null || request.getName().isBlank()) {
            throw new IllegalArgumentException("Product name is required");
        }
        if (request.getPrice() < 0) {
            throw new IllegalArgumentException("Price cannot be negative");
        }
        if (request.getStock() < 0) {
            throw new IllegalArgumentException("Stock cannot be negative");
        }
    }
}
```

---

### Complete Controller

```java
@RestController
@RequestMapping("/api/products")
@CrossOrigin(origins = "*")
public class ProductController {

    private static final Logger log = LoggerFactory.getLogger(ProductController.class);
    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public ResponseEntity<List<ProductResponse>> getAll(
            @RequestParam(required = false) String category,
            @RequestParam(required = false, defaultValue = "false") boolean availableOnly) {

        List<ProductResponse> products;
        if (category != null) {
            products = productService.getProductsByCategory(category);
        } else if (availableOnly) {
            products = productService.getAvailableProducts();
        } else {
            products = productService.getAllProducts();
        }
        return ResponseEntity.ok(products);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProductResponse> getById(@PathVariable int id) {
        return ResponseEntity.ok(productService.getProductById(id));
        // Exception handled by GlobalExceptionHandler!
    }

    @PostMapping
    public ResponseEntity<ProductResponse> create(@RequestBody CreateProductRequest request) {
        ProductResponse created = productService.createProduct(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProductResponse> update(
            @PathVariable int id, @RequestBody CreateProductRequest request) {
        return ResponseEntity.ok(productService.updateProduct(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable int id) {
        productService.deleteProduct(id);
        return ResponseEntity.noContent().build();
    }

    // Special: Update stock
    // PATCH /api/products/1/stock?quantity=10 (add)
    // PATCH /api/products/1/stock?quantity=-5 (remove)
    @PatchMapping("/{id}/stock")
    public ResponseEntity<ProductResponse> updateStock(
            @PathVariable int id, @RequestParam int quantity) {
        return ResponseEntity.ok(productService.updateStock(id, quantity));
    }
}
```

---

### Test Scenarios in Postman

```
1. GET /api/products                    → All products
2. GET /api/products?category=Electronics → Filter by category
3. GET /api/products?availableOnly=true  → Only in-stock
4. GET /api/products/1                  → Single product
5. GET /api/products/999                → 404 (via GlobalExceptionHandler)
6. POST /api/products                   → Create with valid body
7. POST /api/products (invalid price)   → 400 Bad Request
8. PUT /api/products/1                  → Full update
9. PATCH /api/products/1/stock?quantity=20 → Add 20 to stock
10. PATCH /api/products/1/stock?quantity=-5 → Remove 5 from stock
11. DELETE /api/products/2              → Delete
12. DELETE /api/products/999            → 404
```

---

## ✅ Day 13 Checklist

- [ ] Built complete Product Catalog API
- [ ] Implemented GlobalExceptionHandler
- [ ] Clean three-layer architecture (Controller → Service → Repository)
- [ ] All CRUD endpoints working
- [ ] Special stock update endpoint
- [ ] Filter by category and availability
- [ ] Proper error responses via GlobalExceptionHandler
- [ ] Logging throughout
- [ ] Tested all 12 scenarios in Postman
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 14
**Topic:** Mini Project — Task Manager API (Full CRUD + extra features)
This is your Week 2 deliverable!
