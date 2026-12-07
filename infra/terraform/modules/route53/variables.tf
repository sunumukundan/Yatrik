# Route53 Module Variables

variable "environment" {
  description = "Environment name"
  type        = string
}

variable "domain_name" {
  description = "Primary domain name (e.g., yatrik.example.com)"
  type        = string
}

variable "create_hosted_zone" {
  description = "Whether to create a new hosted zone (false = use existing)"
  type        = bool
  default     = true
}

variable "subject_alternative_names" {
  description = "Additional domain names for the certificate (SANs)"
  type        = list(string)
  default     = []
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
  description = "Map of additional subdomains to create (key = subdomain, value = description)"
  type        = map(string)
  default     = {}
}

# ALB outputs from ALB module
variable "alb_dns_name" {
  description = "ALB DNS name"
  type        = string
}

variable "alb_zone_id" {
  description = "ALB hosted zone ID"
  type        = string
}