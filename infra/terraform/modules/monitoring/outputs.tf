# Monitoring Module Outputs

output "dashboard_url" {
  value = "https://${data.aws_region.current.name}.console.aws.amazon.com/cloudwatch/home?region=${data.aws_region.current.name}#dashboards:name=${var.environment}-yatrik-platform"
}

output "jvm_dashboard_url" {
  value = "https://${data.aws_region.current.name}.console.aws.amazon.com/cloudwatch/home?region=${data.aws_region.current.name}#dashboards:name=${var.environment}-yatrik-jvm"
}

output "business_dashboard_url" {
  value = "https://${data.aws_region.current.name}.console.aws.amazon.com/cloudwatch/home?region=${data.aws_region.current.name}#dashboards:name=${var.environment}-yatrik-business"
}

output "sns_topic_arn" {
  value = aws_sns_topic.alarms.arn
}

output "critical_sns_topic_arn" {
  value = aws_sns_topic.critical_alarms.arn
}

output "xray_group_name" {
  value = aws_xray_group.services.group_name
}

output "canary_name" {
  value = var.enable_synthetic_canaries ? "${var.environment}-yatrik-health-check" : "disabled"
}
