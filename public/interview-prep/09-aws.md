# AWS (EC2, S3, RDS, IAM) – Interview Preparation

---

## MEDIUM QUESTIONS

---

### 1. What is EC2 and How Does It Work?

**EC2 (Elastic Compute Cloud)** provides virtual servers (instances) in AWS cloud. You choose OS, CPU, RAM, storage and get a running Linux/Windows server.

```
EC2 Lifecycle:
Pending → Running → Stopping → Stopped → Terminated

Instance Types:
t3.micro   – 2 vCPU, 1GB RAM   – dev/test
t3.medium  – 2 vCPU, 4GB RAM   – small APIs
t3.large   – 2 vCPU, 8GB RAM   – medium workloads
m5.xlarge  – 4 vCPU, 16GB RAM  – application servers
c5.2xlarge – 8 vCPU, 16GB RAM  – compute-heavy
r5.4xlarge – 16vCPU, 128GB RAM – memory-heavy (Redis, Kafka)

Families:
t* – Burstable (baseline CPU + burst credits)
m* – General purpose
c* – Compute optimized
r* – Memory optimized
i* – Storage optimized (NVMe SSDs)
p* – GPU (ML/AI)
```

```bash
# Launch EC2 via AWS CLI
aws ec2 run-instances \
  --image-id ami-0abcdef1234567890 \  # Amazon Linux 2023
  --instance-type t3.medium \
  --key-name my-key-pair \
  --security-group-ids sg-12345678 \
  --subnet-id subnet-12345678 \
  --iam-instance-profile Name=HRMS-EC2-Role \
  --user-data file://startup.sh       # runs on first boot

# startup.sh installs Java, downloads JAR, starts service
```

---

### 2. S3 Basics – Use Cases

**S3 (Simple Storage Service)** is object storage — unlimited files, any size, accessible via URL or API.

```
S3 Structure:
Bucket (unique globally): hrms-company-uploads
├── employees/
│   ├── avatars/emp42.jpg
│   └── documents/emp42-offer-letter.pdf
├── payslips/
│   └── 2024/01/emp42-jan-2024.pdf
└── reports/
    └── headcount-2024-q1.xlsx

URL: https://hrms-company-uploads.s3.ap-south-1.amazonaws.com/payslips/2024/01/emp42-jan-2024.pdf
```

```java
// Spring Boot S3 integration
@Service
public class S3Service {
    @Autowired private S3Client s3Client;
    @Value("${aws.s3.bucket}") private String bucket;

    // Upload file
    public String upload(String key, InputStream inputStream, String contentType) {
        PutObjectRequest request = PutObjectRequest.builder()
            .bucket(bucket)
            .key(key)
            .contentType(contentType)
            .serverSideEncryption(ServerSideEncryption.AES256) // encrypt at rest
            .build();
        s3Client.putObject(request, RequestBody.fromInputStream(inputStream, contentLength));
        return "s3://" + bucket + "/" + key;
    }

    // Generate pre-signed URL (temporary access without credentials)
    public String generatePresignedUrl(String key, Duration expiry) {
        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
            .signatureDuration(expiry)
            .getObjectRequest(r -> r.bucket(bucket).key(key))
            .build();
        return presigner.presignGetObject(presignRequest).url().toString();
        // URL valid for expiry duration – share with employee to download payslip
    }
}
```

**S3 Storage Classes:**
```
Standard            – frequently accessed, low latency
Standard-IA         – infrequent access (backups, old reports)
One Zone-IA         – cheaper, single AZ (easily recreatable data)
Glacier Instant     – archive, millisecond retrieval
Glacier Flexible    – archive, 1-12 hours retrieval
Deep Archive        – lowest cost, 12-48 hours retrieval
Intelligent-Tiering – auto-moves between tiers based on access patterns
```

---

### 3. RDS vs EC2-Hosted Database

| Feature | RDS | EC2-hosted DB |
|---|---|---|
| Management | AWS manages patching, backups, failover | You manage everything |
| Automated backups | Yes (point-in-time recovery) | Manual |
| Multi-AZ failover | Built-in (< 60 sec) | Manual setup |
| Read replicas | 1-click | Manual |
| Scaling | Vertical (resize instance) | Manual |
| Maintenance | AWS handles | Your team |
| Cost | Higher | Lower (if you have expertise) |
| Best for | Most production systems | Special DB configs, custom versions |

```yaml
# RDS Setup (Spring Boot)
spring:
  datasource:
    url: jdbc:mysql://hrms-db.cluster-xxxx.ap-south-1.rds.amazonaws.com:3306/hrms
    username: ${DB_USERNAME}  # from Secrets Manager
    password: ${DB_PASSWORD}
    hikari:
      maximum-pool-size: 20

# RDS Proxy (for Lambda / high-connection scenarios)
# url: jdbc:mysql://hrms-db-proxy.proxy-xxxx.rds.amazonaws.com:3306/hrms
# Multiplexes thousands of DB connections into smaller pool at proxy level
```

---

### 4. IAM – Roles vs Users

| Feature | IAM User | IAM Role |
|---|---|---|
| Has credentials | Yes (access key + secret) | No permanent credentials |
| Assumed by | Humans, CI/CD pipelines | AWS services, EC2, Lambda |
| Long-lived credentials | Yes (risky) | No (temporary STS tokens) |
| Cross-account | Via federation | Yes (native support) |
| Best practice | Humans only, MFA required | Everything else |

```json
// IAM Role for EC2 (HRMS app reads from S3)
// Trust Policy (who can assume this role):
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Service": "ec2.amazonaws.com" },
    "Action": "sts:AssumeRole"
  }]
}

// Permission Policy (what the role can do):
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::hrms-company-uploads/*"
    },
    {
      "Effect": "Allow",
      "Action": "secretsmanager:GetSecretValue",
      "Resource": "arn:aws:secretsmanager:ap-south-1:123456789:secret:hrms/db-*"
    }
  ]
}
// EC2 instances with this role get temporary credentials via Instance Metadata Service
// No need to hardcode credentials in application.properties!
```

---

### 5. Security Groups vs NACL

| Feature | Security Group | Network ACL (NACL) |
|---|---|---|
| Level | Instance level | Subnet level |
| State | Stateful (return traffic auto-allowed) | Stateless (explicit inbound + outbound) |
| Rules | Allow only (no deny) | Allow AND deny |
| Evaluation | All rules evaluated | Rules evaluated in order (lowest number first) |
| Default | All outbound allowed, all inbound blocked | Allow all inbound/outbound |

```
HRMS Security Group Design:

ALB Security Group (sg-alb):
  Inbound: 80/443 from 0.0.0.0/0  (internet)

EC2 Security Group (sg-app):
  Inbound: 8080 from sg-alb only  (only ALB can reach app)

RDS Security Group (sg-db):
  Inbound: 3306 from sg-app only  (only app servers can reach DB)

This is defense in depth:
Internet → ALB → App Servers → RDS
Each layer only accepts traffic from the layer above.
```

---

### 6. CloudWatch Use Cases

```java
// CloudWatch is AWS's monitoring, logging, alerting service

// 1. Application Logs → CloudWatch Logs
// application.yml
logging:
  appenders:
    - type: cloudwatch
      logGroupName: /hrms/production
      logStreamName: hrms-api-{instanceId}

// 2. Custom Metrics (business metrics)
@Service
public class MetricsService {
    @Autowired private CloudWatchClient cloudWatch;

    public void recordApiLatency(String endpoint, double latencyMs) {
        cloudWatch.putMetricData(PutMetricDataRequest.builder()
            .namespace("HRMS/API")
            .metricData(MetricDatum.builder()
                .metricName("RequestLatency")
                .dimensions(Dimension.builder().name("Endpoint").value(endpoint).build())
                .value(latencyMs)
                .unit(StandardUnit.MILLISECONDS)
                .build())
            .build());
    }
}

// 3. Alarms
// CPU > 80% for 5 minutes → scale out (Auto Scaling trigger)
// Error rate > 5% → SNS notification → PagerDuty alert
// RDS connections > 90% → alert DBA

// 4. CloudWatch Dashboard
// Visualize: API latency, error rates, DB connections, JVM heap, thread count

// 5. Structured logging for searchability
log.info("action=payroll_processed empId={} amount={} duration={}ms",
    emp.getId(), payroll.getAmount(), elapsed);
// Can search CloudWatch Logs Insights:
// fields @timestamp, action, empId | filter action="payroll_processed" | stats avg(duration) by bin(1h)
```

---

## HARD QUESTIONS

---

### 7. Designing a Highly Available Backend on AWS

```
Architecture (99.99% SLA):

                    Route 53 (DNS with health checks)
                           │
                    CloudFront (CDN)
                           │
               ┌───────────┴───────────┐
               │   ALB (Multi-AZ)      │   ← Layer 4+7 load balancing
               └───────────┬───────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
  ┌─────▼─────┐      ┌─────▼─────┐      ┌─────▼─────┐
  │EC2 AZ-a   │      │EC2 AZ-b   │      │EC2 AZ-c   │
  │(Auto Scale│      │(Auto Scale│      │(Auto Scale│
  │ Group)    │      │ Group)    │      │ Group)    │
  └─────┬─────┘      └─────┬─────┘      └─────┬─────┘
        └────────────┬──────┘────────────┘
                     │
        ┌────────────┴────────────┐
        │  ElastiCache Redis      │   ← session cache, rate limiting
        │  (cluster mode, 3 AZs)  │
        └────────────────────────┘
                     │
        ┌────────────┴────────────┐
        │  Aurora MySQL           │
        │  (Multi-AZ, 1 writer,   │
        │   read replicas per AZ) │
        └─────────────────────────┘

Availability calculation:
- Each AZ has 99.99% SLA
- 3 AZs: 1 - (0.0001^3) ≈ 99.9999999%
- In practice: limited by slowest component
```

---

### 8. How Do You Secure AWS Resources?

```
Defense in Depth:

1. IDENTITY & ACCESS
   - MFA for all IAM users
   - Least privilege IAM policies
   - No long-term credentials (use roles)
   - AWS Organizations + SCPs for multi-account
   - AWS SSO for human access

2. NETWORK
   - VPC with private subnets for DB/cache
   - Security groups (whitelist only)
   - NACLs as additional layer
   - VPC Flow Logs for network audit
   - WAF on ALB (block SQLi, XSS, bad IPs)
   - AWS Shield for DDoS protection

3. DATA
   - Encryption at rest: RDS, S3, EBS (KMS keys)
   - Encryption in transit: TLS 1.2+, HTTPS only
   - Secrets in AWS Secrets Manager (not env vars)
   - S3 bucket policies + Block Public Access enabled

4. MONITORING & DETECTION
   - CloudTrail (all API calls logged)
   - GuardDuty (threat detection – unusual calls, crypto mining)
   - Security Hub (compliance checks)
   - Config Rules (drift detection)

5. CODE & APPLICATION
   - ECR image scanning
   - Dependency vulnerability scanning (OWASP)
   - No hardcoded credentials in code
```

```java
// Reading secrets from AWS Secrets Manager
@Configuration
public class SecretsConfig {
    @Bean
    public DataSource dataSource() {
        SecretsManagerClient client = SecretsManagerClient.create();
        GetSecretValueResponse response = client.getSecretValue(
            GetSecretValueRequest.builder().secretId("hrms/prod/db-credentials").build()
        );
        DbSecret secret = objectMapper.readValue(response.secretString(), DbSecret.class);

        HikariConfig config = new HikariConfig();
        config.setJdbcUrl(secret.getHost());
        config.setUsername(secret.getUsername());
        config.setPassword(secret.getPassword()); // rotated automatically
        return new HikariDataSource(config);
    }
}
```

---

### 9. S3 Consistency Model

```
Since December 2020: S3 provides STRONG CONSISTENCY for:
- PUT (new or overwrite)
- DELETE
- LIST operations

Before Dec 2020 (read-after-write eventual consistency for some operations):
- Could read stale data immediately after PUT
- Old list results after DELETE

Now:
- PUT object → immediately GET returns latest version
- DELETE → immediately LIST doesn't show it
- Overwrite → immediately GET returns new content

Remaining caveats:
- S3 is still eventually consistent for BUCKET-LEVEL operations (bucket creation)
- Cross-Region Replication has eventual consistency between regions
- Versioning: if multiple clients write simultaneously, S3 stores all versions
  (last-writer-wins on single object without versioning)
```

---

### 10. EC2 Scaling Strategies

```java
// 1. VERTICAL SCALING (Scale Up)
// Resize instance: t3.large → m5.xlarge
// Requires restart, brief downtime
// Limit: largest instance has limits

// 2. HORIZONTAL SCALING (Scale Out) – preferred
// Add more instances behind load balancer

// Auto Scaling Group (ASG) configuration:
{
  "AutoScalingGroupName": "hrms-asg",
  "MinSize": 2,          // always at least 2 for HA
  "MaxSize": 20,         // cost limit
  "DesiredCapacity": 4,
  "HealthCheckType": "ELB",  // ALB determines health
  "TargetGroupARNs": ["arn:aws:elasticloadbalancing:..."],

  "Policies": [
    // Scale out: CPU > 70% for 2 minutes
    {
      "PolicyType": "TargetTrackingScaling",
      "TargetTrackingConfiguration": {
        "PredefinedMetricType": "ASGAverageCPUUtilization",
        "TargetValue": 70.0
      }
    }
  ]
}

// 3. PREDICTIVE SCALING
// Analyze past traffic patterns → pre-scale before peak
// Useful for: salary processing day (1st of month), year-end

// 4. SCHEDULED SCALING
// Scale to 10 instances at 9 AM (business hours start)
// Scale to 2 instances at 7 PM (off hours)

// 5. SPOT INSTANCES (cost saving, stateless workloads)
// 70-90% discount, can be interrupted with 2-minute warning
// Use for: batch processing, background jobs, not for critical APIs
```

---

### 11. Backup & Disaster Recovery Design

```
RTO (Recovery Time Objective) = how fast must we recover?
RPO (Recovery Point Objective) = how much data loss is acceptable?

Strategies:

1. BACKUP & RESTORE (RTO: hours, RPO: hours)
   - RDS automated backups to S3 (daily)
   - Restore to new RDS instance
   - Lowest cost, slowest recovery
   - Use for: dev/test, non-critical systems

2. PILOT LIGHT (RTO: minutes-hours, RPO: minutes)
   - Minimal setup in DR region (just DB + minimal EC2)
   - Replicate data continuously
   - On disaster: scale up DR region
   - Medium cost

3. WARM STANDBY (RTO: minutes, RPO: seconds)
   - Scaled-down prod copy running in DR region
   - Route 53 health check → automatic failover
   - Higher cost

4. MULTI-SITE ACTIVE-ACTIVE (RTO: seconds, RPO: zero)
   - Full production in 2+ regions simultaneously
   - Route 53 latency-based or geolocation routing
   - Aurora Global Database (< 1s replication lag)
   - Highest cost
   - Use for: banking, healthcare, critical systems
```

```yaml
# RDS Automated Backup
aws rds modify-db-instance \
  --db-instance-identifier hrms-prod \
  --backup-retention-period 7 \        # 7 days retention
  --preferred-backup-window "02:00-03:00"

# Cross-region read replica for DR
aws rds create-db-instance-read-replica \
  --db-instance-identifier hrms-dr-replica \
  --source-db-instance-identifier hrms-prod \
  --source-region ap-south-1 \
  --db-instance-class db.r5.large

# S3 Cross-Region Replication
# All uploads automatically replicated to DR bucket in another region
```

---

### 12. Cost Optimization Techniques

```
1. RIGHT-SIZING
   - Use CloudWatch to find underutilized instances (< 40% CPU)
   - Downsize t3.large → t3.medium
   - Use Compute Optimizer recommendations

2. RESERVED INSTANCES / SAVINGS PLANS
   - 1-year commitment: ~40% discount
   - 3-year commitment: ~60% discount
   - Use for: always-running prod servers, RDS

3. SPOT INSTANCES
   - 70-90% cheaper for interruptible workloads
   - Batch processing, ML training, dev environments

4. S3 INTELLIGENT-TIERING
   - Auto-moves old objects to cheaper storage classes
   - Payslips from 2 years ago → Glacier

5. AUTO SCALING
   - Scale to 2 at night, 10 during business hours
   - No idle capacity paying for nothing

6. CACHING
   - ElastiCache reduces DB queries → smaller RDS instance
   - CloudFront reduces origin requests

7. ARCHITECTURE
   - Lambda for infrequent tasks (pay per execution)
   - ECS Fargate vs EC2 (Fargate: no idle cost)

8. DATA TRANSFER
   - Keep traffic within same AZ when possible (free)
   - Cross-AZ: $0.01/GB
   - Use VPC endpoints for S3/DynamoDB (free, no NAT Gateway cost)

AWS Tools:
- Cost Explorer → analyze spending patterns
- Budgets → alert when spending exceeds threshold
- Trusted Advisor → cost optimization recommendations
- Compute Optimizer → right-sizing suggestions
```

---

### 13. IAM Policies – Least Privilege Principle

```json
// OVER-PRIVILEGED (common mistake):
{
  "Effect": "Allow",
  "Action": "*",         // allows EVERYTHING
  "Resource": "*"        // on ALL resources
}

// LEAST PRIVILEGE (correct):
// Only what the HRMS app actually needs:
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "S3PayslipAccess",
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::hrms-payslips/*"  // specific bucket only
    },
    {
      "Sid": "SecretsManagerRead",
      "Effect": "Allow",
      "Action": "secretsmanager:GetSecretValue",
      "Resource": "arn:aws:secretsmanager:ap-south-1:123456:secret:hrms/prod/*"
    },
    {
      "Sid": "CloudWatchLogs",
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": "arn:aws:logs:ap-south-1:123456:log-group:/hrms/*"
    },
    {
      "Sid": "DenyDelete",
      "Effect": "Deny",                    // explicit deny overrides any allow
      "Action": "s3:DeleteBucket",
      "Resource": "*"
    }
  ]
}
```

**Implementing least privilege:**
1. Start with no permissions, add only what's needed
2. Use IAM Access Analyzer to find unused permissions
3. Enable CloudTrail to audit all API calls
4. Review permissions quarterly
5. Use permission boundaries to limit what roles can grant

---

### 14. Real-World AWS Production Issues

```
Issue 1: GRADUAL PERFORMANCE DEGRADATION
Symptom: API latency increasing over 3 hours
Root cause: RDS connection pool exhausted (connection leak)
Fix:
- CloudWatch: RDS DatabaseConnections metric → steadily growing
- Used AWS Performance Insights → identified long-running queries
- Found: one endpoint not closing connections properly
- Fix: proper try-with-resources + added connection pool monitoring

Issue 2: SUDDEN HIGH COSTS
Symptom: AWS bill doubled overnight
Root cause: Dev accidentally left large EC2 instances running
Fix:
- Set up CloudWatch billing alarm (> $500/day)
- AWS Budgets with SNS notification
- Implemented mandatory tagging (Environment, Owner, CostCenter)
- AWS Config rule: terminate untagged instances in dev account

Issue 3: S3 PERMISSION ERROR IN PRODUCTION
Symptom: File uploads failing for specific employees
Root cause: KMS key policy didn't include new EC2 instance profile
Fix:
- CloudTrail → searched for AccessDenied events
- Found: PutObject denied due to KMS encryption
- Added EC2 role ARN to KMS key policy

Issue 4: KAFKA MSK HIGH LAG
Symptom: Events delayed 30+ minutes
Root cause: Single slow consumer blocking partition
Fix:
- MSK consumer group lag metrics in CloudWatch
- Identified partition with high lag
- Increased max.poll.records and processing timeout
- Added parallel processing within consumer

Issue 5: AUTO SCALING NOT TRIGGERING
Symptom: EC2 CPU at 95% but no new instances launched
Root cause: AMI used was from wrong account, failed health check
Fix:
- ASG activity history showed launch failures
- Updated launch template with correct AMI
- Pre-warm AMI with all software pre-installed
```

---

*Next: [10-scenario-design.md](./10-scenario-design.md)*
