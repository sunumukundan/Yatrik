# Monitoring Module for Yatrik Fleet Platform
# Comprehensive observability: CloudWatch dashboards, alarms, log insights, X-Ray, synthetic canaries

# ============================================================
# Data Sources
# ============================================================
data "aws_region" "current" {}

data "aws_caller_identity" "current" {}

# ============================================================
# CloudWatch Dashboard - Main Platform Overview
# ============================================================
resource "aws_cloudwatch_dashboard" "main" {
  dashboard_name = "${var.environment}-yatrik-platform"

  dashboard_body = jsonencode({
    widgets = [
      # Row 1: Cluster Overview
      {
        type   = "metric"
        x      = 0
        y      = 0
        width  = 12
        height = 6
        properties = {
          title = "ECS Cluster - CPU & Memory Utilization"
          period = 60
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            ["AWS/ECS", "CPUUtilization", "ClusterName", var.cluster_name, { label: "CPU %", color: "#1f77b4" }],
            ["AWS/ECS", "MemoryUtilization", "ClusterName", var.cluster_name, { label: "Memory %", color: "#ff7f0e" }]
          ]
          view = "timeSeries"
          stacked = false
          yAxis = { left = { min = 0, max = 100 } }
        }
      },
      {
        type   = "metric"
        x      = 12
        y      = 0
        width  = 12
        height = 6
        properties = {
          title = "ECS Cluster - Running Tasks & Deployments"
          period = 60
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            ["AWS/ECS", "RunningTaskCount", "ClusterName", var.cluster_name, { label: "Running Tasks", color: "#2ca02c" }],
            ["AWS/ECS", "PendingTaskCount", "ClusterName", var.cluster_name, { label: "Pending Tasks", color: "#d62728" }]
          ]
          view = "timeSeries"
          stacked = false
        }
      },
      # Row 2: ALB Metrics
      {
        type   = "metric"
        x      = 0
        y      = 6
        width  = 8
        height = 6
        properties = {
          title = "ALB - Request Rate"
          period = 60
          stat   = "Sum"
          region = data.aws_region.current.name
          metrics = [
            ["AWS/ApplicationELB", "RequestCount", "LoadBalancer", split("/", var.alb_arn)[1], { label: "Total Requests", color: "#1f77b4" }],
            ["AWS/ApplicationELB", "RequestCount", "LoadBalancer", split("/", var.alb_arn)[1], "TargetGroup", split("/", module.alb_target_group_arns["gateway"])[1], { label: "Gateway Requests", color: "#ff7f0e" }]
          ]
          view = "timeSeries"
          stacked = false
        }
      },
      {
        type   = "metric"
        x      = 8
        y      = 6
        width  = 8
        height = 6
        properties = {
          title = "ALB - Latency (p50, p90, p99)"
          period = 60
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            ["AWS/ApplicationELB", "TargetResponseTime", "LoadBalancer", split("/", var.alb_arn)[1], { label: "Avg Latency", stat: "Average", color: "#1f77b4" }],
            ["AWS/ApplicationELB", "TargetResponseTime", "LoadBalancer", split("/", var.alb_arn)[1], { label: "p90 Latency", stat: "p90", color: "#ff7f0e" }],
            ["AWS/ApplicationELB", "TargetResponseTime", "LoadBalancer", split("/", var.alb_arn)[1], { label: "p99 Latency", stat: "p99", color: "#d62728" }]
          ]
          view = "timeSeries"
          stacked = false
          yAxis = { left = { min = 0 } }
        }
      },
      {
        type   = "metric"
        x      = 16
        y      = 6
        width  = 8
        height = 6
        properties = {
          title = "ALB - HTTP Status Codes"
          period = 60
          stat   = "Sum"
          region = data.aws_region.current.name
          metrics = [
            ["AWS/ApplicationELB", "HTTPCode_Target_2XX_Count", "LoadBalancer", split("/", var.alb_arn)[1], { label: "2xx", color: "#2ca02c" }],
            ["AWS/ApplicationELB", "HTTPCode_Target_4XX_Count", "LoadBalancer", split("/", var.alb_arn)[1], { label: "4xx", color: "#ff7f0e" }],
            ["AWS/ApplicationELB", "HTTPCode_Target_5XX_Count", "LoadBalancer", split("/", var.alb_arn)[1], { label: "5xx", color: "#d62728" }],
            ["AWS/ApplicationELB", "HTTPCode_ELB_5XX_Count", "LoadBalancer", split("/", var.alb_arn)[1], { label: "ELB 5xx", color: "#9467bd" }]
          ]
          view = "timeSeries"
          stacked = true
        }
      },
      # Row 3: Service-level CPU & Memory
      {
        type   = "metric"
        x      = 0
        y      = 12
        width  = 24
        height = 6
        properties = {
          title = "ECS Services - CPU Utilization"
          period = 60
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            for name in var.service_names : [
              "AWS/ECS", "CPUUtilization", "ClusterName", var.cluster_name, "ServiceName", name, { label: name }
            ]
          ]
          view = "timeSeries"
          stacked = false
          yAxis = { left = { min = 0, max = 100 } }
        }
      },
      # Row 4: Service-level Memory
      {
        type   = "metric"
        x      = 0
        y      = 18
        width  = 24
        height = 6
        properties = {
          title = "ECS Services - Memory Utilization"
          period = 60
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            for name in var.service_names : [
              "AWS/ECS", "MemoryUtilization", "ClusterName", var.cluster_name, "ServiceName", name, { label: name }
            ]
          ]
          view = "timeSeries"
          stacked = false
          yAxis = { left = { min = 0, max = 100 } }
        }
      },
      # Row 5: Service-level Network & Storage
      {
        type   = "metric"
        x      = 0
        y      = 24
        width  = 12
        height = 6
        properties = {
          title = "ECS Services - Network I/O"
          period = 60
          stat   = "Sum"
          region = data.aws_region.current.name
          metrics = [
            for name in var.service_names : [
              "AWS/ECS", "NetworkRxBytes", "ClusterName", var.cluster_name, "ServiceName", name, { label: "${name} RX" }
            ],
            for name in var.service_names : [
              "AWS/ECS", "NetworkTxBytes", "ClusterName", var.cluster_name, "ServiceName", name, { label: "${name} TX" }
            ]
          ]
          view = "timeSeries"
          stacked = false
        }
      },
      {
        type   = "metric"
        x      = 12
        y      = 24
        width  = 12
        height = 6
        properties = {
          title = "ECS Services - Storage Read/Write"
          period = 60
          stat   = "Sum"
          region = data.aws_region.current.name
          metrics = [
            for name in var.service_names : [
              "AWS/ECS", "StorageReadBytes", "ClusterName", var.cluster_name, "ServiceName", name, { label: "${name} Read" }
            ],
            for name in var.service_names : [
              "AWS/ECS", "StorageWriteBytes", "ClusterName", var.cluster_name, "ServiceName", name, { label: "${name} Write" }
            ]
          ]
          view = "timeSeries"
          stacked = false
        }
      },
      # Row 6: RDS Metrics (aggregated)
      {
        type   = "metric"
        x      = 0
        y      = 30
        width  = 8
        height = 6
        properties = {
          title = "RDS - CPU Utilization"
          period = 60
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            ["AWS/RDS", "CPUUtilization", { label: "All DBs" }]
          ]
          view = "timeSeries"
          stacked = false
          yAxis = { left = { min = 0, max = 100 } }
        }
      },
      {
        type   = "metric"
        x      = 8
        y      = 30
        width  = 8
        height = 6
        properties = {
          title = "RDS - Database Connections"
          period = 60
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            ["AWS/RDS", "DatabaseConnections", { label: "Connections" }]
          ]
          view = "timeSeries"
          stacked = false
        }
      },
      {
        type   = "metric"
        x      = 16
        y      = 30
        width  = 8
        height = 6
        properties = {
          title = "RDS - Free Storage"
          period = 300
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            ["AWS/RDS", "FreeStorageSpace", { label: "Free (GB)", stat: "Average" }]
          ]
          view = "singleValue"
          setPeriodToTimeRange = true
        }
      },
      # Row 7: RDS Per-Database
      {
        type   = "metric"
        x      = 0
        y      = 36
        width  = 12
        height = 6
        properties = {
          title = "RDS - CPU per Database"
          period = 60
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            for db_name in keys(var.rds_endpoints) : [
              "AWS/RDS", "CPUUtilization", "DBInstanceIdentifier", "${var.environment}-yatrik-${db_name}", { label: db_name }
            ]
          ]
          view = "timeSeries"
          stacked = false
          yAxis = { left = { min = 0, max = 100 } }
        }
      },
      {
        type   = "metric"
        x      = 12
        y      = 36
        width  = 12
        height = 6
        properties = {
          title = "RDS - Connections per Database"
          period = 60
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            for db_name in keys(var.rds_endpoints) : [
              "AWS/RDS", "DatabaseConnections", "DBInstanceIdentifier", "${var.environment}-yatrik-${db_name}", { label: db_name }
            ]
          ]
          view = "timeSeries"
          stacked = false
        }
      },
      # Row 8: ALB Target Group Health
      {
        type   = "metric"
        x      = 0
        y      = 42
        width  = 12
        height = 6
        properties = {
          title = "ALB Target Health - Healthy/Unhealthy"
          period = 60
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            ["AWS/ApplicationELB", "HealthyHostCount", "TargetGroup", split("/", module.alb_target_group_arns["gateway"])[1], "LoadBalancer", split("/", var.alb_arn)[1], { label: "Healthy", color: "#2ca02c" }],
            ["AWS/ApplicationELB", "UnHealthyHostCount", "TargetGroup", split("/", module.alb_target_group_arns["gateway"])[1], "LoadBalancer", split("/", var.alb_arn)[1], { label: "Unhealthy", color: "#d62728" }]
          ]
          view = "timeSeries"
          stacked = false
        }
      },
      {
        type   = "metric"
        x      = 12
        y      = 42
        width  = 12
        height = 6
        properties = {
          title = "ALB Target Response Time by Target Group"
          period = 60
          stat   = "Average"
          region = data.aws_region.current.name
          metrics = [
            ["AWS/ApplicationELB", "TargetResponseTime", "TargetGroup", split("/", module.alb_target_group_arns["gateway"])[1], "LoadBalancer", split("/", var.alb_arn)[1], { label: "Gateway", color: "#1f77b4" }]
          ]
          view = "timeSeries"
          stacked = false
          yAxis = { left = { min = 0 } }
        }
      }
    ]
  })
}

# ============================================================
# CloudWatch Dashboard - JVM / Application Metrics
# ============================================================
resource "aws_cloudwatch_dashboard" "jvm" {
  dashboard_name = "${var.environment}-yatrik-jvm"

  dashboard_body = jsonencode({
    widgets = [
      # JVM Metrics per Service (requires Micrometer/Prometheus export)
      {
        type   = "log"
        x      = 0
        y      = 0
        width  = 24
        height = 8
        properties = {
          title = "Application Logs - Errors & Exceptions"
          query = join("\n", [
            "fields @timestamp, @message, @logStream",
            "filter @message /(?i)(error|exception|fatal|panic)/",
            "| sort @timestamp desc",
            "| limit 100"
          ])
          region = data.aws_region.current.name
          source = "/aws/ecs/${var.environment}-yatrik-*"
        }
      },
      {
        type   = "log"
        x      = 0
        y      = 8
        width  = 12
        height = 8
        properties = {
          title = "GC Pause Times (from logs)"
          query = join("\n", [
            "fields @timestamp, @message, @logStream",
            "filter @message /GC.*pause|Garbage Collection/",
            "| parse @message \"pause=*ms\" as pause_ms",
            "| stats avg(pause_ms), max(pause_ms), count() by bin(5m)"
          ])
          region = data.aws_region.current.name
          source = "/aws/ecs/${var.environment}-yatrik-*"
        }
      },
      {
        type   = "log"
        x      = 12
        y      = 8
        width  = 12
        height = 8
        properties = {
          title = "Request Latency (from access logs)"
          query = join("\n", [
            "fields @timestamp, @message, @logStream",
            "filter @message /HTTP.*\\d{3}/",
            "| parse @message \"* * * * * * * * * * *\" as method, path, protocol, status, bytes, referer, ua, latency, xff, host, cache",
            "| stats avg(latency), max(latency), count() by bin(1m)"
          ])
          region = data.aws_region.current.name
          source = "/aws/ecs/${var.environment}-yatrik-gateway"
        }
      }
    ]
  })
}

# ============================================================
# CloudWatch Dashboard - Business Metrics
# ============================================================
resource "aws_cloudwatch_dashboard" "business" {
  dashboard_name = "${var.environment}-yatrik-business"

  dashboard_body = jsonencode({
    widgets = [
      {
        type   = "log"
        x      = 0
        y      = 0
        width  = 12
        height = 8
        properties = {
          title = "Auth - Login/OTP Requests"
          query = join("\n", [
            "fields @timestamp, @message, @logStream",
            "filter @message /auth.*request|OTP.*sent|login.*success|login.*fail/",
            "| stats count() by bin(5m)"
          ])
          region = data.aws_region.current.name
          source = "/aws/ecs/${var.environment}-yatrik-identity-service"
        }
      },
      {
        type   = "log"
        x      = 12
        y      = 0
        width  = 12
        height = 8
        properties = {
          title = "API - Request Volume by Endpoint"
          query = join("\n", [
            "fields @timestamp, @message, @logStream",
            "filter @message /HTTP.*\\d{3}/",
            "| parse @message \"* * * * * * * * * * *\" as method, path, protocol, status, bytes, referer, ua, latency, xff, host, cache",
            "| stats count() by path, bin(5m)"
          ])
          region = data.aws_region.current.name
          source = "/aws/ecs/${var.environment}-yatrik-gateway"
        }
      }
    ]
  })
}

# ============================================================
# SNS Topics for Alerting
# ============================================================
resource "aws_sns_topic" "alarms" {
  name = "${var.environment}-yatrik-alarms"

  tags = {
    Environment = var.environment
  }
}

resource "aws_sns_topic" "critical_alarms" {
  name = "${var.environment}-yatrik-critical-alarms"

  tags = {
    Environment = var.environment
    Severity    = "critical"
  }
}

resource "aws_sns_topic_subscription" "email" {
  count = var.alarm_email != "" ? 1 : 0

  topic_arn = aws_sns_topic.alarms.arn
  protocol  = "email"
  endpoint  = var.alarm_email
}

resource "aws_sns_topic_subscription" "critical_email" {
  count = var.alarm_email != "" ? 1 : 0

  topic_arn = aws_sns_topic.critical_alarms.arn
  protocol  = "email"
  endpoint  = var.alarm_email
}

# Slack/webhook integration (optional)
resource "aws_sns_topic_subscription" "webhook" {
  count = var.alarm_webhook_url != "" ? 1 : 0

  topic_arn = aws_sns_topic.alarms.arn
  protocol  = "https"
  endpoint  = var.alarm_webhook_url
}

# ============================================================
# CloudWatch Alarms - Infrastructure
# ============================================================

# ECS Cluster Alarms
resource "aws_cloudwatch_metric_alarm" "cluster_cpu_high" {
  alarm_name          = "${var.environment}-yatrik-cluster-high-cpu"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 3
  metric_name         = "CPUUtilization"
  namespace           = "AWS/ECS"
  period              = 60
  statistic           = "Average"
  threshold           = 80
  alarm_description   = "ECS cluster CPU utilization > 80% for 3 minutes"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  dimensions = {
    ClusterName = var.cluster_name
  }

  tags = {
    Environment = var.environment
    Tier        = "infrastructure"
  }
}

resource "aws_cloudwatch_metric_alarm" "cluster_memory_high" {
  alarm_name          = "${var.environment}-yatrik-cluster-high-memory"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 3
  metric_name         = "MemoryUtilization"
  namespace           = "AWS/ECS"
  period              = 60
  statistic           = "Average"
  threshold           = 85
  alarm_description   = "ECS cluster memory utilization > 85% for 3 minutes"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  dimensions = {
    ClusterName = var.cluster_name
  }

  tags = {
    Environment = var.environment
    Tier        = "infrastructure"
  }
}

# ECS Service Alarms
resource "aws_cloudwatch_metric_alarm" "service_cpu_high" {
  for_each = toset(var.service_names)

  alarm_name          = "${var.environment}-yatrik-${each.key}-high-cpu"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 3
  metric_name         = "CPUUtilization"
  namespace           = "AWS/ECS"
  period              = 60
  statistic           = "Average"
  threshold           = 80
  alarm_description   = "High CPU utilization for ${each.key} service"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  dimensions = {
    ClusterName = var.cluster_name
    ServiceName = each.key
  }

  tags = {
    Environment = var.environment
    Service     = each.key
    Tier        = "application"
  }
}

resource "aws_cloudwatch_metric_alarm" "service_memory_high" {
  for_each = toset(var.service_names)

  alarm_name          = "${var.environment}-yatrik-${each.key}-high-memory"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 3
  metric_name         = "MemoryUtilization"
  namespace           = "AWS/ECS"
  period              = 60
  statistic           = "Average"
  threshold           = 85
  alarm_description   = "High memory utilization for ${each.key} service"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  dimensions = {
    ClusterName = var.cluster_name
    ServiceName = each.key
  }

  tags = {
    Environment = var.environment
    Service     = each.key
    Tier        = "application"
  }
}

resource "aws_cloudwatch_metric_alarm" "service_tasks_low" {
  for_each = toset(var.service_names)

  alarm_name          = "${var.environment}-yatrik-${each.key}-low-tasks"
  comparison_operator = "LessThanThreshold"
  evaluation_periods  = 2
  metric_name         = "RunningTaskCount"
  namespace           = "AWS/ECS"
  period              = 60
  statistic           = "Average"
  threshold           = 1
  alarm_description   = "Service ${each.key} has fewer than expected running tasks"
  alarm_actions       = [aws_sns_topic.critical_alarms.arn]
  ok_actions          = [aws_sns_topic.critical_alarms.arn]

  dimensions = {
    ClusterName = var.cluster_name
    ServiceName = each.key
  }

  tags = {
    Environment = var.environment
    Service     = each.key
    Tier        = "application"
    Severity    = "critical"
  }
}

resource "aws_cloudwatch_metric_alarm" "service_deployment_failed" {
  for_each = toset(var.service_names)

  alarm_name          = "${var.environment}-yatrik-${each.key}-deployment-failed"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 1
  metric_name         = "DeploymentFailedCount"
  namespace           = "AWS/ECS"
  period              = 300
  statistic           = "Sum"
  threshold           = 0
  alarm_description   = "Deployment failed for ${each.key} service"
  alarm_actions       = [aws_sns_topic.critical_alarms.arn]
  ok_actions          = [aws_sns_topic.critical_alarms.arn]

  dimensions = {
    ClusterName = var.cluster_name
    ServiceName = each.key
  }

  tags = {
    Environment = var.environment
    Service     = each.key
    Tier        = "deployment"
    Severity    = "critical"
  }
}

# ALB Alarms
resource "aws_cloudwatch_metric_alarm" "alb_5xx" {
  alarm_name          = "${var.environment}-yatrik-alb-5xx-errors"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "HTTPCode_Target_5XX_Count"
  namespace           = "AWS/ApplicationELB"
  period              = 60
  statistic           = "Sum"
  threshold           = 5
  alarm_description   = "ALB returning 5xx errors from targets"
  alarm_actions       = [aws_sns_topic.critical_alarms.arn]
  ok_actions          = [aws_sns_topic.critical_alarms.arn]

  dimensions = {
    LoadBalancer = split("/", var.alb_arn)[1]
  }

  tags = {
    Environment = var.environment
    Tier        = "infrastructure"
    Severity    = "critical"
  }
}

resource "aws_cloudwatch_metric_alarm" "alb_elb_5xx" {
  alarm_name          = "${var.environment}-yatrik-alb-elb-5xx"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "HTTPCode_ELB_5XX_Count"
  namespace           = "AWS/ApplicationELB"
  period              = 60
  statistic           = "Sum"
  threshold           = 5
  alarm_description   = "ALB itself returning 5xx errors (capacity/routing issues)"
  alarm_actions       = [aws_sns_topic.critical_alarms.arn]
  ok_actions          = [aws_sns_topic.critical_alarms.arn]

  dimensions = {
    LoadBalancer = split("/", var.alb_arn)[1]
  }

  tags = {
    Environment = var.environment
    Tier        = "infrastructure"
    Severity    = "critical"
  }
}

resource "aws_cloudwatch_metric_alarm" "alb_latency" {
  alarm_name          = "${var.environment}-yatrik-alb-high-latency"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 3
  metric_name         = "TargetResponseTime"
  namespace           = "AWS/ApplicationELB"
  period              = 60
  statistic           = "Average"
  threshold           = 3
  alarm_description   = "ALB target response time > 3s average"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  dimensions = {
    LoadBalancer = split("/", var.alb_arn)[1]
  }

  tags = {
    Environment = var.environment
    Tier        = "infrastructure"
  }
}

resource "aws_cloudwatch_metric_alarm" "alb_target_health" {
  alarm_name          = "${var.environment}-yatrik-alb-unhealthy-targets"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "UnHealthyHostCount"
  namespace           = "AWS/ApplicationELB"
  period              = 60
  statistic           = "Average"
  threshold           = 0
  alarm_description   = "ALB has unhealthy targets in gateway target group"
  alarm_actions       = [aws_sns_topic.critical_alarms.arn]
  ok_actions          = [aws_sns_topic.critical_alarms.arn]

  dimensions = {
    LoadBalancer = split("/", var.alb_arn)[1]
    TargetGroup  = split("/", module.alb_target_group_arns["gateway"])[1]
  }

  tags = {
    Environment = var.environment
    Tier        = "infrastructure"
    Severity    = "critical"
  }
}

resource "aws_cloudwatch_metric_alarm" "alb_request_spike" {
  alarm_name          = "${var.environment}-yatrik-alb-request-spike"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "RequestCount"
  namespace           = "AWS/ApplicationELB"
  period              = 60
  statistic           = "Sum"
  threshold           = 10000
  alarm_description   = "Unusual spike in ALB request count (possible DDoS or bug)"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  dimensions = {
    LoadBalancer = split("/", var.alb_arn)[1]
  }

  tags = {
    Environment = var.environment
    Tier        = "infrastructure"
  }
}

# RDS Alarms
resource "aws_cloudwatch_metric_alarm" "rds_cpu_high" {
  alarm_name          = "${var.environment}-yatrik-rds-high-cpu"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 5
  metric_name         = "CPUUtilization"
  namespace           = "AWS/RDS"
  period              = 60
  statistic           = "Average"
  threshold           = 80
  alarm_description   = "RDS CPU utilization > 80% for 5 minutes"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  tags = {
    Environment = var.environment
    Tier        = "database"
  }
}

resource "aws_cloudwatch_metric_alarm" "rds_connections_high" {
  alarm_name          = "${var.environment}-yatrik-rds-high-connections"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 3
  metric_name         = "DatabaseConnections"
  namespace           = "AWS/RDS"
  period              = 60
  statistic           = "Average"
  threshold           = 80
  alarm_description   = "RDS connection count > 80% of max_connections"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  tags = {
    Environment = var.environment
    Tier        = "database"
  }
}

resource "aws_cloudwatch_metric_alarm" "rds_storage_low" {
  alarm_name          = "${var.environment}-yatrik-rds-low-storage"
  comparison_operator = "LessThanThreshold"
  evaluation_periods  = 1
  metric_name         = "FreeStorageSpace"
  namespace           = "AWS/RDS"
  period              = 300
  statistic           = "Average"
  threshold           = 5368709120 # 5GB
  alarm_description   = "RDS free storage < 5GB"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  tags = {
    Environment = var.environment
    Tier        = "database"
  }
}

resource "aws_cloudwatch_metric_alarm" "rds_replica_lag" {
  alarm_name          = "${var.environment}-yatrik-rds-replica-lag"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 3
  metric_name         = "ReplicaLag"
  namespace           = "AWS/RDS"
  period              = 60
  statistic           = "Average"
  threshold           = 60
  alarm_description   = "RDS read replica lag > 60 seconds"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  tags = {
    Environment = var.environment
    Tier        = "database"
  }
}

resource "aws_cloudwatch_metric_alarm" "rds_iops_high" {
  alarm_name          = "${var.environment}-yatrik-rds-high-iops"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 5
  metric_name         = "ReadIOPS"
  namespace           = "AWS/RDS"
  period              = 60
  statistic           = "Average"
  threshold           = 3000
  alarm_description   = "RDS Read IOPS > 3000 (approaching gp3 limits)"
  alarm_actions       = [aws_sns_topic.alarms.arn]
  ok_actions          = [aws_sns_topic.alarms.arn]

  tags = {
    Environment = var.environment
    Tier        = "database"
  }
}

# ============================================================
# Log Insights Queries (Saved for Debugging)
# ============================================================
# These are referenced in dashboards and can be run manually

# ============================================================
# Synthetic Canaries (Uptime Monitoring)
# ============================================================
resource "aws_synthetics_canary" "health_check" {
  count = var.enable_synthetic_canaries ? 1 : 0

  name                    = "${var.environment}-yatrik-health-check"
  runtime_version         = "syn-nodejs-puppeteer-3.8"
  start_canary            = true
  artifact_s3_location    = "s3://${aws_s3_bucket.canary_artifacts.bucket}/${var.environment}/canary/"
  execution_role_arn      = aws_iam_role.synthetics.arn
  schedule_expression     = "rate(5 minutes)"
  run_config_timeout      = 60
  run_config_memory_in_mb = 1024

  vpc_config {
    security_group_ids = [var.synthetics_security_group_id]
    subnet_ids         = var.private_subnet_ids
  }

  code {
    handler = "handler.handler"
    script  = <<-EOF
      const synthetics = require('Synthetics');
      const log = require('SyntheticsLogger');

      const apiCanaryBlueprint = async function () {
        const url = '${var.alb_dns_name}';
        const endpoints = [
          '/actuator/health',
          '/auth/otp/request',
        ];

        for (const endpoint of endpoints) {
          const fullUrl = `https://${url}${endpoint}`;
          let response;
          try {
            response = await synthetics.executeHttpStep('Verify ${endpoint}', fullUrl, {
              method: endpoint === '/auth/otp/request' ? 'POST' : 'GET',
              headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'CloudWatch-Synthetics-HealthCheck'
              },
              body: endpoint === '/auth/otp/request' ? JSON.stringify({ phone: '+15551234567' }) : undefined
            });
          } catch (error) {
            log.error(`Failed to call ${fullUrl}: ${error}`);
            throw error;
          }

          if (response.statusCode < 200 || response.statusCode >= 400) {
            throw new Error(`Endpoint ${endpoint} returned ${response.statusCode}`);
          }

          log.info(`Endpoint ${endpoint} OK: ${response.statusCode}`);
        }
      };

      exports.handler = async () => {
        return await apiCanaryBlueprint();
      };
    EOF
  }

  tags = {
    Environment = var.environment
    Purpose     = "uptime-monitoring"
  }
}

resource "aws_s3_bucket" "canary_artifacts" {
  count = var.enable_synthetic_canaries ? 1 : 0

  bucket = "${var.environment}-yatrik-canary-artifacts-${random_id.canary_suffix.hex}"

  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_s3_bucket_versioning" "canary_artifacts" {
  count = var.enable_synthetic_canaries ? 1 : 0

  bucket = aws_s3_bucket.canary_artifacts[0].id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "canary_artifacts" {
  count = var.enable_synthetic_canaries ? 1 : 0

  bucket = aws_s3_bucket.canary_artifacts[0].id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "random_id" "canary_suffix" {
  count = var.enable_synthetic_canaries ? 1 : 0

  byte_length = 8
}

resource "aws_iam_role" "synthetics" {
  count = var.enable_synthetic_canaries ? 1 : 0

  name = "${var.environment}-yatrik-synthetics-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = "sts:AssumeRole"
      Effect = "Allow"
      Principal = {
        Service = "lambda.amazonaws.com"
      }
    }]
  })
}

resource "aws_iam_role_policy_attachment" "synthetics_basic" {
  count = var.enable_synthetic_canaries ? 1 : 0

  role       = aws_iam_role.synthetics[0].name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_iam_role_policy_attachment" "synthetics_vpc" {
  count = var.enable_synthetic_canaries ? 1 : 0

  role       = aws_iam_role.synthetics[0].name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaVPCAccessExecutionRole"
}

resource "aws_iam_policy" "synthetics_s3" {
  count = var.enable_synthetic_canaries ? 1 : 0

  name = "${var.environment}-yatrik-synthetics-s3"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = [
        "s3:PutObject",
        "s3:GetObject",
        "s3:ListBucket"
      ]
      Effect   = "Allow"
      Resource = [
        aws_s3_bucket.canary_artifacts[0].arn,
        "${aws_s3_bucket.canary_artifacts[0].arn}/*"
      ]
    }]
  })
}

resource "aws_iam_role_policy_attachment" "synthetics_s3" {
  count = var.enable_synthetic_canaries ? 1 : 0

  role       = aws_iam_role.synthetics[0].name
  policy_arn = aws_iam_policy.synthetics_s3[0].arn
}

# Synthetics Alarm
resource "aws_cloudwatch_metric_alarm" "canary_failed" {
  count = var.enable_synthetic_canaries ? 1 : 0

  alarm_name          = "${var.environment}-yatrik-canary-failed"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "Failed"
  namespace           = "AWS/Synthetics"
  period              = 300
  statistic           = "Sum"
  threshold           = 1
  alarm_description   = "Synthetic canary health check failed"
  alarm_actions       = [aws_sns_topic.critical_alarms.arn]
  ok_actions          = [aws_sns_topic.critical_alarms.arn]

  dimensions = {
    CanaryName = "${var.environment}-yatrik-health-check"
  }

  tags = {
    Environment = var.environment
    Severity    = "critical"
  }
}

# ============================================================
# X-Ray Tracing (for distributed tracing)
# ============================================================
resource "aws_xray_group" "services" {
  group_name = "${var.environment}-yatrik-services"
  filter_expression = "service(name(${var.environment}-yatrik-*, {startsWith: true}))"
  insights_configuration {
    insights_enabled = true
    notifications_enabled = true
  }
  tags = {
    Environment = var.environment
  }
}

# ============================================================
# Container Insights Enhanced Metrics
# ============================================================
# Already enabled in ECS cluster, but we can add custom metrics here

# ============================================================
# Outputs
# ============================================================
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