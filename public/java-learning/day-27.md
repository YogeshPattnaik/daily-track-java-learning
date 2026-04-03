# ☕ Day 27 — Deployment: Build JAR + Run on Server

> **Week:** 4 of 4 | **Phase:** Advanced + Production
> **Date:** April 29, 2026
> **Estimated Time:** 5–6 hours

---

## 🎯 Goal for Today
Learn to package your Spring Boot app as a JAR, configure it for production, and deploy it — either locally, on a cloud server, or via Docker.

---

## 🌅 Morning Block — Deployment Concepts (1 hr)

### Spring Boot Deployment Options

| Option | Description | Difficulty |
|--------|-------------|------------|
| Run JAR locally | Simple, for testing | ⭐ |
| Docker container | Portable, reproducible | ⭐⭐ |
| AWS EC2 | Real cloud server | ⭐⭐⭐ |
| Railway / Render | Free cloud deployment | ⭐⭐ |
| AWS Elastic Beanstalk | Managed AWS | ⭐⭐⭐ |

Today: JAR + Docker + cloud-ready config

---

## 💻 Main Block — Build and Deploy (4 hrs)

### Step 1: Build the JAR

```bash
# In project root (where pom.xml is)

# Skip tests during build
./mvnw clean package -DskipTests

# With tests
./mvnw clean package

# Windows
mvnw.cmd clean package -DskipTests
```

Output: `target/your-app-0.0.1-SNAPSHOT.jar`

---

### Step 2: Run the JAR

```bash
java -jar target/your-app-0.0.1-SNAPSHOT.jar

# With production profile
java -jar target/your-app.jar --spring.profiles.active=prod

# With custom port
java -jar target/your-app.jar --server.port=9090

# Override properties at runtime
java -jar target/your-app.jar \
  --spring.datasource.url=jdbc:mysql://prod-db:3306/mydb \
  --spring.datasource.password=prodpassword
```

---

### Step 3: Production Configuration

```properties
# application-prod.properties
server.port=8080

# Production DB
spring.datasource.url=jdbc:mysql://localhost:3306/blogdb
spring.datasource.username=appuser
spring.datasource.password=strongPassword123

# No schema changes in prod!
spring.jpa.hibernate.ddl-auto=validate

# Less logging
logging.level.root=WARN
logging.level.com.learning=INFO
logging.file.name=/var/log/blogapi/app.log

# Security
server.error.include-stacktrace=never
server.error.include-message=never
```

---

### Step 4: Environment Variables (Best Practice)

Don't hardcode secrets in properties files!

```properties
# application.properties — use env vars
spring.datasource.url=${DB_URL:jdbc:mysql://localhost:3306/blogdb}
spring.datasource.username=${DB_USERNAME:root}
spring.datasource.password=${DB_PASSWORD:root123}
jwt.secret=${JWT_SECRET:defaultDevSecretKeyNotForProduction}
jwt.expiration=${JWT_EXPIRATION:86400000}
```

Run with env vars:
```bash
DB_URL=jdbc:mysql://prod-server:3306/blogdb \
DB_PASSWORD=supersecret \
JWT_SECRET=myProdSecretKey \
java -jar app.jar --spring.profiles.active=prod
```

---

### Step 5: Dockerize (Important!)

Create `Dockerfile` in project root:

```dockerfile
# Multi-stage build

# Stage 1: Build
FROM maven:3.9-eclipse-temurin-17 AS builder
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline -B  # cache dependencies
COPY src ./src
RUN mvn clean package -DskipTests

# Stage 2: Run
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=builder /app/target/*.jar app.jar

EXPOSE 8080

ENV SPRING_PROFILES_ACTIVE=prod

ENTRYPOINT ["java", "-jar", "app.jar"]
```

Create `docker-compose.yml`:

```yaml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "8080:8080"
    environment:
      - DB_URL=jdbc:mysql://mysql:3306/blogdb
      - DB_USERNAME=appuser
      - DB_PASSWORD=apppassword
      - JWT_SECRET=myDockerSecretKey
      - SPRING_PROFILES_ACTIVE=prod
    depends_on:
      mysql:
        condition: service_healthy

  mysql:
    image: mysql:8
    ports:
      - "3306:3306"
    environment:
      - MYSQL_ROOT_PASSWORD=rootpassword
      - MYSQL_DATABASE=blogdb
      - MYSQL_USER=appuser
      - MYSQL_PASSWORD=apppassword
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 10s
      timeout: 5s
      retries: 5
    volumes:
      - mysql_data:/var/lib/mysql

volumes:
  mysql_data:
```

**Run with Docker:**
```bash
# Build and start
docker-compose up --build

# Background
docker-compose up -d --build

# View logs
docker-compose logs -f app

# Stop
docker-compose down
```

---

### Step 6: Deploy to Railway (Free Cloud)

1. Push your code to GitHub
2. Go to https://railway.app → Sign in with GitHub
3. New Project → Deploy from GitHub Repo
4. Add MySQL service: New → Database → Add MySQL
5. Add environment variables:
   - `DB_URL` = Railway MySQL URL (auto-provided)
   - `JWT_SECRET` = your secret
   - `SPRING_PROFILES_ACTIVE` = prod
6. Railway builds and deploys automatically!

---

### Step 7: .gitignore and Security

Make sure these are in `.gitignore`:
```gitignore
# Never commit these!
*.jar
target/
application-prod.properties
.env
*.env

# Logs
logs/
*.log
```

---

### Step 8: Systemd Service (Linux server)

If deploying to a Linux server (Ubuntu/Debian):
```bash
# Copy JAR to server
scp target/blog-api.jar user@server:/opt/blogapi/app.jar

# Create service file
sudo nano /etc/systemd/system/blogapi.service
```

```ini
[Unit]
Description=Blog API Spring Boot Application
After=network.target

[Service]
User=blogapi
WorkingDirectory=/opt/blogapi
ExecStart=/usr/bin/java -jar /opt/blogapi/app.jar --spring.profiles.active=prod
EnvironmentFile=/opt/blogapi/.env
Restart=on-failure
StandardOutput=append:/var/log/blogapi/app.log
StandardError=append:/var/log/blogapi/error.log

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable blogapi
sudo systemctl start blogapi
sudo systemctl status blogapi
```

---

## ✅ Day 27 Checklist

- [ ] Built JAR with `mvnw clean package`
- [ ] Ran JAR locally from command line
- [ ] Created application-prod.properties
- [ ] Used environment variables for secrets
- [ ] Created Dockerfile (multi-stage)
- [ ] Created docker-compose.yml with app + MySQL
- [ ] Tested Docker deployment locally
- [ ] App runs at localhost:8080 via Docker
- [ ] .gitignore updated to exclude secrets
- [ ] (Bonus) Deployed to Railway or Render
- [ ] Pushed to GitHub

---

## 🔮 Tomorrow: Day 28-29
**Topic:** FINAL PROJECT — Full production backend with Auth + CRUD + DB + Clean architecture
Build your portfolio project!
