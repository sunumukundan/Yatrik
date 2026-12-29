# Yatrik Fleet Platform - Terraform Variables

variable "aws_region" {
  description = "AWS region for deployment"
  type        = string
  default     = "ap-south-1"
}

variable "environment" {
  description = "Environment name (dev, staging, prod)"
  type        = string
  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "Environment must be dev, staging, or prod."
  }
}

variable "vpc_cidr" {
  description = "CIDR block for VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "public_subnets" {
  description = "Public subnet CIDR blocks"
  type        = list(string)
  default     = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]
}

variable "private_subnets" {
  description = "Private subnet CIDR blocks"
  type        = list(string)
  default     = ["10.0.11.0/24", "10.0.12.0/24", "10.0.13.0/24"]
}

variable "db_subnets" {
  description = "Database subnet CIDR blocks"
  type        = list(string)
  default     = ["10.0.21.0/24", "10.0.22.0/24", "10.0.23.0/24"]
}

# Database configuration
variable "db_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.t3.micro"
}

variable "db_allocated_storage" {
  description = "Allocated storage in GB"
  type        = number
  default     = 20
}

variable "db_backup_retention_period" {
  description = "Backup retention period in days"
  type        = number
  default     = 7
}

variable "db_deletion_protection" {
  description = "Enable deletion protection"
  type        = bool
  default     = true
}

variable "db_performance_insights" {
  description = "Enable performance insights"
  type        = bool
  default     = true
}

# Service resource configuration
variable "identity_service_cpu" {
  description = "Identity service CPU units"
  type        = number
  default     = 512
}

variable "identity_service_memory" {
  description = "Identity service memory in MB"
  type        = number
  default     = 1024
}

variable "identity_service_desired_count" {
  description = "Identity service desired count"
  type        = number
  default     = 2
}

variable "gateway_cpu" {
  description = "Gateway CPU units"
  type        = number
  default     = 256
}

variable "gateway_memory" {
  description = "Gateway memory in MB"
  type        = number
  default     = 512
}

variable "gateway_desired_count" {
  description = "Gateway desired count"
  type        = number
  default     = 2
}

variable "fleet_service_cpu" {
  description = "Fleet service CPU units"
  type        = number
  default     = 512
}

variable "fleet_service_memory" {
  description = "Fleet service memory in MB"
  type        = number
  default     = 1024
}

variable "fleet_service_desired_count" {
  description = "Fleet service desired count"
  type        = number
  default     = 2
}

variable "trip_service_cpu" {
  description = "Trip service CPU units"
  type        = number
  default     = 512
}

variable "trip_service_memory" {
  description = "Trip service memory in MB"
  type        = number
  default     = 1024
}

variable "trip_service_desired_count" {
  description = "Trip service desired count"
  type        = number
  default     = 2
}

variable "ledger_service_cpu" {
  description = "Ledger service CPU units"
  type        = number
  default     = 512
}

variable "ledger_service_memory" {
  description = "Ledger service memory in MB"
  type        = number
  default     = 1024
}

variable "ledger_service_desired_count" {
  description = "Ledger service desired count"
  type        = number
  default     = 2
}

variable "reporting_service_cpu" {
  description = "Reporting service CPU units"
  type        = number
  default     = 512
}

variable "reporting_service_memory" {
  description = "Reporting service memory in MB"
  type        = number
  default     = 1024
}

variable "reporting_service_desired_count" {
  description = "Reporting service desired count"
  type        = number
  default     = 1
}

variable "frontend_cpu" {
  description = "Frontend CPU units"
  type        = number
  default     = 256
}

variable "frontend_memory" {
  description = "Frontend memory in MB"
  type        = number
  default     = 512
}

variable "frontend_desired_count" {
  description = "Frontend desired count"
  type        = number
  default     = 2
}

# External secrets (set via environment variables or SSM)
variable "turnstile_secret_key" {
  description = "Cloudflare Turnstile secret key (empty = generate random)"
  type        = string
  default     = ""
  sensitive   = true
}

variable "twilio_account_sid" {
  description = "Twilio Account SID for WhatsApp"
  type        = string
  default     = ""
  sensitive   = true
}

variable "twilio_auth_token" {
  description = "Twilio Auth Token"
  type        = string
  default     = ""
  sensitive   = true
}

variable "twilio_whatsapp_from" {
  description = "Twilio WhatsApp from number"
  type        = string
  default     = "whatsapp:+14155238886"
  sensitive   = true
}

variable "smtp_host" {
  description = "SMTP host for email"
  type        = string
  default     = ""
  sensitive   = true
}

variable "smtp_port" {
  description = "SMTP port"
  type        = string
  default     = "587"
  sensitive   = true
}

variable "smtp_username" {
  description = "SMTP username"
  type        = string
  default     = ""
  sensitive   = true
}

variable "smtp_password" {
  description = "SMTP password"
  type        = string
  default     = ""
  sensitive   = true
}

variable "smtp_from" {
  description = "SMTP from address"
  type        = string
  default     = "noreply@yatrik.local"
  sensitive   = true
}

variable "super_admin_password" {
  description = "Super admin password"
  type        = string
  default     = ""
  sensitive   = true
}

variable "acm_certificate_arn" {
  description = "ACM certificate ARN for HTTPS (optional)"
  type        = string
  default     = ""
}

variable "alarm_email" {
  description = "Email for CloudWatch alarms"
  type        = string
  default     = ""
}

# Domain & DNS
variable "domain_name" {
  description = "Primary domain name (e.g., yatrik.example.com)"
  type        = string
  default     = ""
}

variable "create_hosted_zone" {
  description = "Create Route53 hosted zone (false = use existing)"
  type        = bool
  default     = true
}

variable "subject_alternative_names" {
  description = "Additional domains for ACM certificate"
  type        = list(string)
  default     = []
}

variable "create_www_record" {
  description = "Create www subdomain"
  type        = bool
  default     = true
}

variable "create_api_subdomain" {
  description = "Create api subdomain"
  type        = bool
  default     = false
}

# Cloudflare
variable "enable_cloudflare" {
  description = "Let Cloudflare manage DNS/SSL for domain_name (requires cloudflare_api_token). When false, Route53 creates the ALB records instead."
  type        = bool
  default     = false
}

variable "cloudflare_account_id" {
  description = "Cloudflare account ID (required for the Turnstile widget)"
  type        = string
  default     = ""
}

variable "cloudflare_api_token" {
  description = "Cloudflare API token"
  type        = string
  default     = ""
  sensitive   = true
}

variable "cloudflare_enable_proxy" {
  description = "Enable Cloudflare proxy (orange cloud)"
  type        = bool
  default     = true
}

variable "cloudflare_enable_waf" {
  description = "Enable Cloudflare WAF rules"
  type        = bool
  default     = true
}

variable "cloudflare_otp_rate_limit" {
  description = "OTP rate limit per 5 min per IP"
  type        = number
  default     = 5
}

variable "cloudflare_api_rate_limit" {
  description = "API rate limit per minute per IP"
  type        = number
  default     = 100
}

variable "cloudflare_enable_bot_management" {
  description = "Enable Cloudflare Bot Management (Enterprise)"
  type        = bool
  default     = false
}