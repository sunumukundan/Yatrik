# Monitoring Module Variables

variable "environment" {
  description = "Environment name"
  type        = string
}

variable "cluster_name" {
  description = "ECS cluster name"
  type        = string
}

variable "service_names" {
  description = "List of service names"
  type        = list(string)
}

variable "alb_arn" {
  description = "ALB ARN"
  type        = string
}

variable "alarm_email" {
  description = "Email for alarm notifications"
  type        = string
  default     = ""
}

variable "alarm_webhook_url" {
  description = "Optional webhook URL for alarm notifications"
  type        = string
  default     = ""
}

variable "alb_target_group_arns" {
  description = "Map of ALB target group ARNs by service name"
  type        = map(string)
  default     = {}
}

variable "rds_endpoints" {
  description = "Map of RDS instance endpoints by database name"
  type        = map(string)
  default     = {}
}

variable "enable_synthetic_canaries" {
  description = "Enable CloudWatch Synthetics canaries"
  type        = bool
  default     = false
}

variable "synthetics_security_group_id" {
  description = "Security group ID for synthetics canaries"
  type        = string
  default     = ""
}

variable "private_subnet_ids" {
  description = "Private subnet IDs for synthetics canaries"
  type        = list(string)
  default     = []
}