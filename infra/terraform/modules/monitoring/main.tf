# Monitoring Module for Yatrik Fleet Platform

# CloudWatch Dashboard
resource "aws_cloudwatch_dashboard" "main" {
  dashboard_name = "${var.environment}-yatrik-platform"

  dashboard_body = jsonencode({
    widgets = [
      # Cluster Overview
      {
        type   = "metric"
        x      = 0
        y      = 0
        width  = 12
        height = 6
        properties = {
          title = "ECS Cluster - CPU & Memory Utilization"
          period = 300
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            ["AWS/ECS", "CPUUtilization", "ClusterName", var.cluster_name, { label: "CPU %" }],
            ["AWS/ECS", "MemoryUtilization", "ClusterName", var.cluster_name, { label: "Memory %" }]
          ]
          view = "timeSeries"
          stacked = false
        }
      },
      # ALB Metrics
      {
        type   = "metric"
        x      = 12
        y      = 0
        width  = 12
        height = 6
        properties = {
          title = "ALB - Request Count & Latency"
          period = 300
          stat   = "Sum"
          region = data.aws_region.current.name
          metrics = [
            ["AWS/ApplicationELB", "RequestCount", "LoadBalancer", split("/", var.alb_arn)[1], { label: "Request Count" }],
            ["AWS/ApplicationELB", "TargetResponseTime", "LoadBalancer", split("/", var.alb_arn)[1], { label: "Avg Latency (s)", stat: "Average" }]
          ]
          view = "timeSeries"
          stacked = false
        }
      },
      # Service-level metrics
      {
        type   = "metric"
        x      = 0
        y      = 6
        width  = 24
        height = 6
        properties = {
          title = "ECS Services - CPU Utilization"
          period = 300
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            for name in var.service_names : [
              "AWS/ECS", "CPUUtilization", "ClusterName", var.cluster_name, "ServiceName", name, { label: name }
            ]
          ]
          view = "timeSeries"
          stacked = false
        }
      },
      # Memory utilization per service
      {
        type   = "metric"
        x      = 0
        y      = 12
        width  = 24
        height = 6
        properties = {
          title = "ECS Services - Memory Utilization"
          period = 300
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            for name in var.service_names : [
              "AWS/ECS", "MemoryUtilization", "ClusterName", var.cluster_name, "ServiceName", name, { label: name }
            ]
          ]
          view = "timeSeries"
          stacked = false
        }
      },
      # RDS Metrics
      {
        type   = "metric"
        x      = 0
        y      = 18
        width  = 12
        height = 6
        properties = {
          title = "RDS - CPU & Connections"
          period = 300
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            ["AWS/RDS", "CPUUtilization", { label: "CPU %" }],
            ["AWS/RDS", "DatabaseConnections", { label: "Connections" }]
          ]
          view = "timeSeries"
          stacked = false
        }
      },
      # RDS Storage
      {
        type   = "metric"
        x      = 12
        y      = 18
        width  = 12
        height = 6
        properties = {
          title = "RDS - Free Storage & IOPS"
          period = 300
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            ["AWS/RDS", "FreeStorageSpace", { label: "Free Storage (bytes)" }],
            ["AWS/RDS", "ReadIOPS", { label: "Read IOPS" }],
            ["AWS/RDS", "WriteIOPS", { label: "Write IOPS" }]
          ]
          view = "timeSeries"
          stacked = false
        }
      }
    ]
  })
}

# SNS Topic for Alarms
resource "aws_sns_topic" "alarms" {
  name = "${var.environment}-yatrik-alarms"

  tags = {
    Environment = var.environment
  }
}

# SNS Topic Subscription (email - configure with real email)
resource "aws_sns_topic_subscription" "email" {
  count = var.alarm_email != "" ? 1 : 0

  topic_arn = aws_sns_topic.alarms.arn
  protocol  = "email"
  endpoint  = var.alarm_email
}

# CloudWatch Alarms

# High CPU Alarm
resource "aws_cloudwatch_metric_alarm" "high_cpu" {
  for_each = toset(var.service_names)

  alarm_name          = "${var.environment}-yatrik-${each.key}-high-cpu"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "CPUUtilization"
  namespace           = "AWS/ECS"
  period              = 300
  statistic           = "Average"
  threshold           = 80
  alarm_description   = "High CPU utilization for ${each.key}"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  dimensions = {
    ClusterName = var.cluster_name
    ServiceName = each.key
  }

  tags = {
    Environment = var.environment
    Service     = each.key
  }
}

# High Memory Alarm
resource "aws_cloudwatch_metric_alarm" "high_memory" {
  for_each = toset(var.service_names)

  alarm_name          = "${var.environment}-yatrik-${each.key}-high-memory"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "MemoryUtilization"
  namespace           = "AWS/ECS"
  period              = 300
  statistic           = "Average"
  threshold           = 85
  alarm_description   = "High memory utilization for ${each.key}"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  dimensions = {
    ClusterName = var.cluster_name
    ServiceName = each.key
  }

  tags = {
    Environment = var.environment
    Service     = each.key
  }
}

# ALB 5xx Errors Alarm
resource "aws_cloudwatch_metric_alarm" "alb_5xx" {
  alarm_name          = "${var.environment}-yatrik-alb-5xx-errors"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "HTTPCode_Target_5XX_Count"
  namespace           = "AWS/ApplicationELB"
  period              = 300
  statistic           = "Sum"
  threshold           = 10
  alarm_description   = "ALB returning 5xx errors"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  dimensions = {
    LoadBalancer = split("/", var.alb_arn)[1]
  }

  tags = {
    Environment = var.environment
  }
}

# ALB Target Response Time Alarm
resource "aws_cloudwatch_metric_alarm" "alb_latency" {
  alarm_name          = "${var.environment}-yatrik-alb-high-latency"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 3
  metric_name         = "TargetResponseTime"
  namespace           = "AWS/ApplicationELB"
  period              = 300
  statistic           = "Average"
  threshold           = 5
  alarm_description   = "ALB target response time > 5s"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  dimensions = {
    LoadBalancer = split("/", var.alb_arn)[1]
  }

  tags = {
    Environment = var.environment
  }
}

# RDS CPU Alarm
resource "aws_cloudwatch_metric_alarm" "rds_cpu" {
  alarm_name          = "${var.environment}-yatrik-rds-high-cpu"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 3
  metric_name         = "CPUUtilization"
  namespace           = "AWS/RDS"
  period              = 300
  statistic           = "Average"
  threshold           = 80
  alarm_description   = "RDS CPU utilization > 80%"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  tags = {
    Environment = var.environment
  }
}

# RDS Free Storage Alarm
resource "aws_cloudwatch_metric_alarm" "rds_storage" {
  alarm_name          = "${var.environment}-yatrik-rds-low-storage"
  comparison_operator = "LessThanThreshold"
  evaluation_periods  = 1
  metric_name         = "FreeStorageSpace"
  namespace           = "AWS/RDS"
  period              = 300
  statistic           = "Average"
  threshold           = 2147483648 # 2GB
  alarm_description   = "RDS free storage < 2GB"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  tags = {
    Environment = var.environment
  }
}

# Data source
data "aws_region" "current" {}

# Outputs
output "dashboard_url" {
  value = "https://${data.aws_region.current.name}.console.aws.amazon.com/cloudwatch/home?region=${data.aws_region.current.name}#dashboards:name=${var.environment}-yatrik-platform"
}

output "sns_topic_arn" {
  value = aws_sns_topic.alarms.arn
}