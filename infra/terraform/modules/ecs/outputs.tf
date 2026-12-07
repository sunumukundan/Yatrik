# ECS Module Outputs

output "cluster_name" {
  value = aws_ecs_cluster.main.name
}

output "cluster_arn" {
  value = aws_ecs_cluster.main.arn
}

output "service_arns" {
  value = {
    for name, svc in aws_ecs_service.services : name => svc.arn
  }
}

output "task_definition_arns" {
  value = {
    for name, td in aws_ecs_task_definition.services : name => td.arn
  }
}

output "log_group_names" {
  value = {
    for name, lg in aws_cloudwatch_log_group.services : name => lg.name
  }
}