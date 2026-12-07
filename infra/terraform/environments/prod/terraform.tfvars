# Production Environment Configuration

aws_region = "ap-south-1"
environment = "prod"

# Network
vpc_cidr = "10.0.0.0/16"

public_subnets = [
  "10.0.1.0/24",
  "10.0.2.0/24",
  "10.0.3.0/24"
]

private_subnets = [
  "10.0.11.0/24",
  "10.0.12.0/24",
  "10.0.13.0/24"
]

db_subnets = [
  "10.0.21.0/24",
  "10.0.22.0/24",
  "10.0.23.0/24"
]

# Database - production sizing
db_instance_class = "db.r6g.large"
db_allocated_storage = 100
db_backup_retention_period = 30
db_deletion_protection = true
db_performance_insights = true

# Service resources - production sizing
identity_service_cpu = 1024
identity_service_memory = 2048
identity_service_desired_count = 3

gateway_cpu = 512
gateway_memory = 1024
gateway_desired_count = 3

fleet_service_cpu = 1024
fleet_service_memory = 2048
fleet_service_desired_count = 3

trip_service_cpu = 1024
trip_service_memory = 2048
trip_service_desired_count = 3

ledger_service_cpu = 1024
ledger_service_memory = 2048
ledger_service_desired_count = 3

reporting_service_cpu = 1024
reporting_service_memory = 2048
reporting_service_desired_count = 2

frontend_cpu = 512
frontend_memory = 1024
frontend_desired_count = 3

# External secrets (set via environment variables in CI/CD)
# turnstile_secret_key = ""
# twilio_account_sid = ""
# twilio_auth_token = ""
# smtp_host = ""
# smtp_password = ""
# super_admin_password = ""

# ACM certificate ARN for HTTPS (auto-created via Route53 module if domain_name set)
# acm_certificate_arn = ""

# Alarm email
alarm_email = "alerts@yourdomain.com"

# Domain & DNS (REQUIRED for production HTTPS)
# domain_name = "yatrik.example.com"
# create_hosted_zone = true
# create_www_record = true
# create_api_subdomain = true
# subject_alternative_names = ["*.yatrik.example.com", "api.yatrik.example.com"]

# Cloudflare (RECOMMENDED for production - WAF, DDoS, caching, Turnstile)
# cloudflare_api_token = "your-cloudflare-api-token"
# cloudflare_enable_proxy = true
# cloudflare_enable_waf = true
# cloudflare_otp_rate_limit = 5
# cloudflare_api_rate_limit = 100
# cloudflare_enable_bot_management = false