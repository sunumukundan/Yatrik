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