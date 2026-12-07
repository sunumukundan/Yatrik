# ECR Module Variables

variable "environment" {
  description = "Environment name"
  type        = string
}

variable "service_names" {
  description = "List of service names for ECR repositories"
  type        = list(string)
}