# ECS Module Variables

variable "environment" {
  description = "Environment name"
  type        = string
}

variable "vpc_id" {
  description = "VPC ID"
  type        = string
}

variable "private_subnet_ids" {
  description = "Private subnet IDs"
  type        = list(string)
}

variable "security_group_id" {
  description = "ECS security group ID"
  type        = string
}

variable "ecr_repositories" {
  description = "ECR repository URLs"
  type = map(string)
}

variable "alb_target_group_arns" {
  description = "ALB target group ARNs"
  type = map(string)
}

variable "secrets_arns" {
  description = "Secrets Manager ARNs"
  type = object({
    db_secrets  = map(string)
    app_secrets = string
  })
}

variable "services" {
  description = "Service configurations"
  type = map(object({
    cpu                 = number
    memory              = number
    desired_count       = number
    container_port      = number
    health_path         = string
    env_vars            = map(string)
    secrets             = list(string)
    target_group_arn    = optional(string, "")
  }))
}