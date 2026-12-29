# Yatrik Fleet Platform - Terraform Outputs

output "vpc_id" {
  description = "VPC ID"
  value       = module.vpc.vpc_id
}

output "vpc_cidr" {
  description = "VPC CIDR block"
  value       = module.vpc.vpc_cidr
}

output "public_subnet_ids" {
  description = "Public subnet IDs"
  value       = module.vpc.public_subnet_ids
}

output "private_subnet_ids" {
  description = "Private subnet IDs"
  value       = module.vpc.private_subnet_ids
}

output "db_subnet_ids" {
  description = "Database subnet IDs"
  value       = module.vpc.db_subnet_ids
}

output "ecr_repository_urls" {
  description = "ECR repository URLs"
  value       = module.ecr.repository_urls
}

output "rds_endpoints" {
  description = "RDS database endpoints"
  value       = module.rds.db_endpoints
}

output "rds_read_replica_endpoints" {
  description = "RDS read replica endpoints (if enabled)"
  value       = module.rds.db_read_replica_endpoints
}

output "secrets_arns" {
  description = "Secrets Manager ARNs"
  value       = module.secrets.secret_arns
}

output "alb_dns_name" {
  description = "ALB DNS name"
  value       = module.alb.alb_dns_name
}

output "alb_arn" {
  description = "ALB ARN"
  value       = module.alb.alb_arn
}

output "alb_target_group_arns" {
  description = "ALB target group ARNs"
  value       = module.alb.target_group_arns
}

output "ecs_cluster_name" {
  description = "ECS cluster name"
  value       = module.ecs.cluster_name
}

output "ecs_cluster_arn" {
  description = "ECS cluster ARN"
  value       = module.ecs.cluster_arn
}

output "ecs_service_arns" {
  description = "ECS service ARNs"
  value       = module.ecs.service_arns
}

output "cloudwatch_log_groups" {
  description = "CloudWatch log group names"
  value       = module.ecs.log_group_names
}

output "monitoring_dashboard_url" {
  description = "CloudWatch dashboard URL"
  value       = module.monitoring.dashboard_url
}

# Route53 outputs
output "hosted_zone_id" {
  description = "Route53 hosted zone ID"
  value       = var.domain_name != "" ? module.route53[0].hosted_zone_id : ""
}

output "name_servers" {
  description = "Route53 name servers (delegate these at your registrar)"
  value       = var.domain_name != "" ? module.route53[0].name_servers : []
}

output "acm_certificate_arn" {
  description = "ACM certificate ARN attached to the ALB"
  value       = var.domain_name != "" ? module.route53[0].certificate_arn : var.acm_certificate_arn
}

# Cloudflare outputs
output "cloudflare_zone_id" {
  description = "Cloudflare zone ID"
  value       = var.domain_name != "" && var.enable_cloudflare ? module.cloudflare[0].zone_id : ""
}

output "cloudflare_ssl_mode" {
  description = "Cloudflare SSL mode"
  value       = var.domain_name != "" && var.enable_cloudflare ? module.cloudflare[0].ssl_mode : "n/a"
}