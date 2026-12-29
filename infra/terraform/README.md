# Yatrik Fleet Platform - AWS Infrastructure (Terraform)

## Overview

This Terraform configuration provisions a complete production-ready AWS infrastructure for the Yatrik Fleet Platform:

- **VPC** with public, private, and database subnets across 3 AZs
- **ECS Fargate** cluster for containerized services
- **RDS PostgreSQL** databases (one per service)
- **Application Load Balancer** with HTTPS termination
- **ECR** repositories for Docker images
- **Secrets Manager** for secure credential storage
- **CloudWatch** monitoring, dashboards, and alarms
- **Service Discovery** for inter-service communication

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         AWS Cloud                               │
│  ┌──────────────┐                                               │
│  │   Route 53   │  (Custom domain → ALB)                       │
│  └──────┬───────┘                                               │
│         │                                                       │
│  ┌──────▼───────┐                                               │
│  │     ALB      │  (HTTPS, WAF, Access Logs)                   │
│  └──────┬───────┘                                               │
│         │                                                       │
│  ┌──────▼──────────────────────────────────────────────────┐   │
│  │                    VPC (10.0.0.0/16)                     │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐      │   │
│  │  │  Public     │  │  Private    │  │  Database   │      │   │
│  │  │  Subnets    │  │  Subnets    │  │  Subnets    │      │   │
│  │  │  (ALB, NAT) │  │  (ECS)      │  │  (RDS)      │      │   │
│  │  └─────────────┘  └──────┬──────┘  └─────────────┘      │   │
│  │                         │                                │   │
│  │         ┌───────────────┼───────────────┐                │   │
│  │         ▼               ▼               ▼                │   │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐         │   │
│  │  │   ECS      │  │   ECR      │  │   RDS      │         │   │
│  │  │   Fargate  │  │   Repos    │  │  (x4 DBs)  │         │   │
│  │  └────────────┘  └────────────┘  └────────────┘         │   │
│  │         │                                    │           │   │
│  │         ▼                                    ▼           │   │
│  │  ┌────────────┐                      ┌────────────┐     │   │
│  │  │ Secrets    │                      │ CloudWatch │     │   │
│  │  │ Manager    │                      │ Monitoring │     │   │
│  │  └────────────┘                      └────────────┘     │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## Prerequisites

1. **AWS Account** with appropriate permissions
2. **Terraform** >= 1.5.0
3. **AWS CLI** configured
4. **S3 Bucket** for Terraform state (create manually first)
5. **DynamoDB Table** for state locking (create manually first)
6. **ACM Certificate** for HTTPS (optional, for production)
7. **IAM Roles** for GitHub Actions (see below)

## Quick Start

### 1. Create Backend Resources (one-time)

```bash
# Create S3 bucket for state
aws s3 mb s3://yatrik-terraform-state-dev --region ap-south-1
aws s3api put-bucket-versioning --bucket yatrik-terraform-state-dev --versioning-configuration Status=Enabled
aws s3api put-bucket-encryption --bucket yatrik-terraform-state-dev --server-side-encryption-configuration '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'

# Create DynamoDB table for locking
aws dynamodb create-table \
  --table-name yatrik-terraform-locks-dev \
  --attribute-definitions AttributeName=LockID,AttributeType=S \
  --key-schema AttributeName=LockID,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --region ap-south-1
```

### 2. Configure Environment Variables

Copy and edit the tfvars file:

```bash
cp environments/dev/terraform.tfvars environments/dev/terraform.tfvars.local
# Edit terraform.tfvars.local with your values
```

### 3. Initialize and Deploy

```bash
cd infra/terraform

# Initialize with backend config
terraform init -backend-config="environments/dev/backend.hcl"

# Plan
terraform plan -var-file="environments/dev/terraform.tfvars.local"

# Apply
terraform apply -var-file="environments/dev/terraform.tfvars.local"
```

## GitHub Actions Deployment

### Required IAM Roles

Create these IAM roles in your AWS account:

**GitHubActionsTerraformRole** (for infra-deploy.yml):
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::ACCOUNT_ID:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com"
        },
        "StringLike": {
          "token.actions.githubusercontent.com:sub": "repo:OWNER/REPO:*"
        }
      }
    }
  ]
}
```

Attach policies:
- `AdministratorAccess` (or custom policy with required permissions)

**GitHubActionsDeployRole** (for app-deploy.yml):
- `AmazonECS_FullAccess`
- `AmazonECR_FullAccess`
- `AWSCloudFormationFullAccess` (for ECS service updates)
- `AmazonSSMReadOnlyAccess` (for parameter store)

### Required GitHub Secrets

Add these secrets to your GitHub repository:

| Secret | Description |
|--------|-------------|
| `AWS_ACCOUNT_ID` | Your 12-digit AWS account ID |
| `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile secret |
| `TWILIO_ACCOUNT_SID` | Twilio Account SID |
| `TWILIO_AUTH_TOKEN` | Twilio Auth Token |
| `TWILIO_WHATSAPP_FROM` | WhatsApp from number |
| `SMTP_HOST` | SMTP server host |
| `SMTP_PORT` | SMTP port (587) |
| `SMTP_USERNAME` | SMTP username |
| `SMTP_PASSWORD` | SMTP password |
| `SMTP_FROM` | From email address |
| `SUPER_ADMIN_PASSWORD` | Super admin password |
| `ACM_CERTIFICATE_ARN` | ACM cert ARN for HTTPS |
| `ALARM_EMAIL` | Email for CloudWatch alarms |

### Deploy via GitHub Actions

1. Go to **Actions** → **Infrastructure Deploy**
2. Click **Run workflow**
3. Select environment (`dev` or `prod`)
4. Select action (`plan`, `apply`, `destroy`)
5. Click **Run workflow**

For application deployment:
1. Go to **Actions** → **Application Deploy**
2. Select environment and services
3. Click **Run workflow**

## Service Endpoints

After deployment, services are accessible via ALB:

| Service | Internal Port | Path |
|---------|---------------|------|
| Gateway | 8080 | `/` (all routes) |
| Identity | 8096 | `/auth/*`, `/users/*`, `/platform/*` |
| Fleet | 8082 | `/vehicles/*`, `/drivers/*`, `/maintenance/*` |
| Trip | 8083 | `/trips/*`, `/vehicles/*/expenses` |
| Ledger | 8084 | `/parties/*`, `/reminders/*` |
| Reporting | 8085 | `/reports/*` |
| Frontend | 8080 | `/` (SPA) |

## Inter-Service Communication

Services communicate via **Service Discovery** (AWS Cloud Map):

```
http://identity-service.dev.yatrik.local:8096
http://fleet-service.dev.yatrik.local:8082
http://trip-service.dev.yatrik.local:8083
http://ledger-service.dev.yatrik.local:8084
http://reporting-service.dev.yatrik.local:8085
```

## Database Access

Databases are in private subnets. Access via:

1. **SSM Session Manager** (bastion-less):
   ```bash
   aws ssm start-session --target <ec2-instance-id>
   ```

2. **VPN/Direct Connect** to VPC

3. **RDS Proxy** (can be added for connection pooling)

## Monitoring

### CloudWatch Dashboard
```
https://ap-south-1.console.aws.amazon.com/cloudwatch/home?region=ap-south-1#dashboards:name=dev-yatrik-platform
```

### Key Metrics
- ECS CPU/Memory per service
- ALB Request Count, Latency, 5xx Errors
- RDS CPU, Connections, Free Storage

### Alarms (via SNS)
- High CPU (>80%) / Memory (>85%) per service
- ALB 5xx errors >10/5min
- ALB Latency >5s
- RDS CPU >80%, Free Storage <2GB

## Security

- **VPC** with no direct internet access for services
- **Security Groups** least-privilege
- **Secrets Manager** for all credentials
- **Encryption** at rest (RDS, ECR, S3) and in transit (TLS)
- **IAM Roles** for service permissions (no hardcoded keys)
- **WAF** can be attached to ALB (add `aws_wafv2_web_acl_association`)

## Cost Optimization

### Dev Environment
- `db.t3.micro` RDS instances
- 1 task per service
- 256 CPU / 512 MB per task
- Short backup retention

### Production Environment
- `db.r6g.large` RDS instances
- 3 tasks per service (HA)
- 1024 CPU / 2048 MB per task
- 30-day backup retention
- Performance Insights enabled

## Cleanup

```bash
# Destroy infrastructure
terraform destroy -var-file="environments/dev/terraform.tfvars.local"

# Or via GitHub Actions with action=destroy
```

**⚠️ Warning**: This deletes all data including RDS databases. Ensure backups are taken first.

## Troubleshooting

### ECS Service Not Starting
```bash
# Check service events
aws ecs describe-services --cluster dev-yatrik-cluster --services dev-yatrik-identity-service

# Check task logs
aws logs tail /aws/ecs/dev-yatrik-identity-service --follow
```

### ALB Health Checks Failing
```bash
# Check target group health
aws elbv2 describe-target-health --target-group-arn <arn>

# Verify security groups allow ALB → ECS traffic
```

### Database Connection Issues
```bash
# Verify security group allows ECS SG on port 5432
# Check Secrets Manager has correct credentials
# Verify RDS is in available state
```

## Domain, HTTPS & Cloudflare

### Route53 + ACM Certificate (Automatic HTTPS)

The Terraform configuration includes a **Route53 module** that:
1. Creates/uses a Route53 hosted zone for your domain
2. Requests an ACM certificate with DNS validation
3. Creates DNS records (A/ALIAS) pointing to the ALB
4. Outputs the validated certificate ARN for ALB HTTPS listener

**Configuration** (in `terraform.tfvars` or GitHub secrets):
```hcl
domain_name = "yatrik.example.com"           # Your domain
create_hosted_zone = true                    # Create zone (false = use existing)
create_www_record = true                     # Create www.yatrik.example.com
create_api_subdomain = true                  # Create api.yatrik.example.com
subject_alternative_names = ["*.yatrik.example.com"]
```

**What happens automatically:**
- ACM certificate requested with DNS validation (only when `domain_name` is set)
- Route53 records created for validation (CNAME)
- Certificate validated and attached to ALB
- A/ALIAS records created for apex, www, api subdomains (in the `dns` module, unless `enable_cloudflare = true`)
- ALB listener on 443 with an HTTP→HTTPS redirect on port 80

**Gateway URL for the Amplify frontend:** after `apply`, set the Amplify
environment variable `VITE_API_BASE_URL` to `https://api.<domain>` (when
`create_api_subdomain = true`) or `https://<domain>` (apex). No `/api` suffix.
Also set `SPRING_WEB_CORS_ALLOWED_ORIGINS=https://<amplify-app>.amplifyapp.com`
on the gateway, and add the Amplify hostname to the Turnstile widget domains.

### Cloudflare (WAF, DDoS, Caching, Turnstile)

The **Cloudflare module** provides:
- **DNS Proxy** (orange cloud) - hides origin IP, enables WAF/caching
- **WAF Rules** - OWASP managed rules + custom rules for:
  - API rate limiting (100 req/min/IP)
  - OTP endpoint protection (5 req/5min/IP)
- **SSL/TLS** - Full (strict) mode, TLS 1.2+, HTTP/2, HTTP/3
- **Cache Rules** - Long cache for static assets, bypass for API
- **Turnstile Widget** - Created automatically for bot protection
- **Bot Management** - Optional (Enterprise plan)

**Configuration:**
```hcl
cloudflare_api_token = "your-api-token"      # From Cloudflare dashboard
cloudflare_enable_proxy = true               # Orange cloud
cloudflare_enable_waf = true                 # WAF rules
cloudflare_otp_rate_limit = 5                # OTP requests per 5min/IP
cloudflare_api_rate_limit = 100              # API requests per min/IP
cloudflare_enable_bot_management = false     # Requires Enterprise
```

**Cloudflare API Token Permissions:**
- Zone → DNS → Edit
- Zone → WAF → Edit
- Zone → SSL and Certificates → Edit
- Zone → Page Rules → Edit
- Zone → Cache Rules → Edit
- Account → Turnstile → Edit

### Quick Setup Checklist

1. **Buy/configure domain** (Route53, GoDaddy, Namecheap, etc.)
2. **If using external registrar:** Update nameservers to Route53 after `terraform apply`
3. **Get Cloudflare API token** with above permissions
4. **Add GitHub secrets** (see workflow file)
5. **Deploy:**
   ```bash
   # Dev (optional domain)
   terraform apply -var="domain_name=dev.yatrik.example.com"
   
   # Prod (required)
   terraform apply -var="domain_name=yatrik.example.com" \
     -var="cloudflare_api_token=$CLOUDFLARE_TOKEN"
   ```
6. **Verify HTTPS** works at `https://your-domain.com/actuator/health`

## File Structure

```
infra/terraform/
├── main.tf                 # Root module
├── variables.tf            # Input variables
├── outputs.tf              # Outputs
├── modules/
│   ├── vpc/               # VPC, subnets, SGs, NAT
│   ├── ecr/               # ECR repositories
│   ├── rds/               # RDS PostgreSQL instances
│   ├── secrets/           # Secrets Manager
│   ├── alb/               # Application Load Balancer
│   ├── ecs/               # ECS Fargate cluster & services
│   └── monitoring/        # CloudWatch dashboards & alarms
└── environments/
    ├── dev/
    │   ├── backend.hcl    # Backend config
    │   └── terraform.tfvars  # Dev variables
    └── prod/
        ├── backend.hcl
        └── terraform.tfvars
```

## Customization

### Add a New Service
1. Add service to `ecr` module `service_names`
2. Add service config to `ecs` module `services` map
3. Add target group to `alb` module if needs external access
4. Add database to `rds` module if needs own DB
5. Add secrets to `secrets` module

### Enable RDS Read Replicas
Add to `rds` module:
```hcl
resource "aws_db_instance" "read_replica" {
  for_each = var.databases
  # ... replica config
}
```

### Add WAF to ALB
```hcl
resource "aws_wafv2_web_acl" "main" {
  # ... WAF rules
}

resource "aws_wafv2_web_acl_association" "alb" {
  resource_arn = aws_lb.main.arn
  web_acl_arn  = aws_wafv2_web_acl.main.arn
}
```