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