# Dev Environment Configuration

aws_region = "ap-south-1"
environment = "dev"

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

# Database - smaller for dev
db_instance_class = "db.t3.micro"
db_allocated_storage = 20
db_backup_retention_period = 1
db_deletion_protection = false
db_performance_insights = false

# Service resources - smaller for dev
identity_service_cpu = 256
identity_service_memory = 512
identity_service_desired_count = 1

gateway_cpu = 256
gateway_memory = 512
gateway_desired_count = 1

fleet_service_cpu = 256
fleet_service_memory = 512
fleet_service_desired_count = 1

trip_service_cpu = 256
trip_service_memory = 512
trip_service_desired_count = 1

ledger_service_cpu = 256
ledger_service_memory = 512
ledger_service_desired_count = 1

reporting_service_cpu = 256
reporting_service_memory = 512
reporting_service_desired_count = 1

frontend_cpu = 256
frontend_memory = 512
frontend_desired_count = 1

# External secrets (set via environment variables in CI/CD)
# turnstile_secret_key = ""
# twilio_account_sid = ""
# twilio_auth_token = ""
# smtp_host = ""
# smtp_password = ""
# super_admin_password = ""

# No ACM certificate for dev (use HTTP)
acm_certificate_arn = ""

# Alarm email
alarm_email = ""

# Domain & DNS (set for dev if you have a dev domain)
# domain_name = "dev.yatrik.example.com"
# create_hosted_zone = true
# create_www_record = true
# create_api_subdomain = false
# subject_alternative_names = ["*.dev.yatrik.example.com"]

# Cloudflare (set if using Cloudflare for dev)
# cloudflare_api_token = ""
# cloudflare_enable_proxy = true
# cloudflare_enable_waf = true
# cloudflare_otp_rate_limit = 10
# cloudflare_api_rate_limit = 200
# cloudflare_enable_bot_management = false