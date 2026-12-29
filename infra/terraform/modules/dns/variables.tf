# Route53 ALB DNS Records Variables

variable "hosted_zone_id" {
  description = "Route53 hosted zone ID"
  type        = string
}

variable "domain_name" {
  description = "Primary domain name (e.g., yatrik.example.com)"
  type        = string
}

variable "alb_dns_name" {
  description = "ALB DNS name"
  type        = string
}

variable "alb_zone_id" {
  description = "ALB hosted zone ID"
  type        = string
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
