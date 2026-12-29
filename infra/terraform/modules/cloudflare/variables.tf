# Cloudflare Module Variables

variable "environment" {
  description = "Environment name"
  type        = string
}

variable "domain_name" {
  description = "Primary domain name (e.g., yatrik.example.com)"
  type        = string
}

variable "cloudflare_account_id" {
  description = "Cloudflare account ID (required for the Turnstile widget)"
  type        = string
  default     = ""
}

variable "cloudflare_api_token" {
  description = "Cloudflare API token with DNS/Zone/WAF permissions"
  type        = string
  sensitive   = true
}

variable "alb_dns_name" {
  description = "ALB DNS name for CNAME records"
  type        = string
}

variable "enable_proxy" {
  description = "Enable Cloudflare proxy (orange cloud) for DNS records"
  type        = bool
  default     = true
}

variable "create_www_record" {
  description = "Create www subdomain record"
  type        = bool
  default     = true
}

variable "create_api_subdomain" {
  description = "Create api subdomain record"
  type        = bool
  default     = false
}

variable "additional_subdomains" {
  description = "Map of additional subdomains to create"
  type        = map(string)
  default     = {}
}

# SSL/TLS
variable "enable_always_https" {
  description = "Always use HTTPS (redirect HTTP to HTTPS)"
  type        = bool
  default     = true
}

variable "edge_certificate_type" {
  description = "Edge certificate type (shared, dedicated, advanced)"
  type        = string
  default     = "shared"
}

# WAF
variable "enable_waf_custom_rules" {
  description = "Enable custom WAF rules"
  type        = bool
  default     = true
}

variable "api_rate_limit_threshold" {
  description = "API rate limit threshold per minute per IP"
  type        = number
  default     = 100
}

variable "otp_rate_limit_threshold" {
  description = "OTP endpoint rate limit threshold per 5 minutes per IP"
  type        = number
  default     = 5
}

variable "enable_bot_management" {
  description = "Enable Cloudflare Bot Management (requires Enterprise plan)"
  type        = bool
  default     = false
}

# Page Rules
variable "enable_page_rules" {
  description = "Enable Cloudflare Page Rules"
  type        = bool
  default     = true
}

# Cache Rules
variable "enable_cache_rules" {
  description = "Enable Cloudflare Cache Rules"
  type        = bool
  default     = true
}

# Let's Encrypt (alternative to ACM)
variable "enable_letsencrypt" {
  description = "Enable Let's Encrypt ACME challenge record"
  type        = bool
  default     = false
}

variable "acme_challenge_value" {
  description = "ACME challenge value for Let's Encrypt"
  type        = string
  default     = ""
  sensitive   = true
}

# Turnstile
variable "enable_turnstile" {
  description = "Create Turnstile widget for bot protection"
  type        = bool
  default     = true
}