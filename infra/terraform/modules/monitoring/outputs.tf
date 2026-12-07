# Monitoring Module Outputs

output "dashboard_url" {
  value = "https://${data.aws_region.current.name}.console.aws.amazon.com/cloudwatch/home?region=${data.aws_region.current.name}#dashboards:name=${var.environment}-yatrik-platform"
}

output "sns_topic_arn" {
  value = aws_sns_topic.alarms.arn
}