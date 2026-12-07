# RDS Module for Yatrik Fleet Platform

# IAM Role for RDS Enhanced Monitoring
resource "aws_iam_role" "rds_monitoring" {
  name = "${var.environment}-yatrik-rds-monitoring"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = "sts:AssumeRole"
      Effect = "Allow"
      Principal = {
        Service = "monitoring.rds.amazonaws.com"
      }
    }]
  })
}

resource "aws_iam_role_policy_attachment" "rds_monitoring" {
  role       = aws_iam_role.rds_monitoring.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonRDSEnhancedMonitoringRole"
}

# Parameter Group
resource "aws_db_parameter_group" "postgres" {
  for_each = var.databases

  name   = "${var.environment}-yatrik-${each.key}-pg-params"
  family = "postgres16"

  parameter {
    name  = "timezone"
    value = "Asia/Kolkata"
  }

  parameter {
    name  = "log_statement"
    value = "ddl"
  }

  parameter {
    name  = "log_min_duration_statement"
    value = "1000"
  }

  tags = {
    Environment = var.environment
    Service     = each.key
  }
}

# RDS Instances (one per service database)
resource "aws_db_instance" "databases" {
  for_each = var.databases

  identifier             = "${var.environment}-yatrik-${each.key}"
  engine                 = "postgres"
  engine_version         = "16.3"
  instance_class         = each.value.instance_class
  allocated_storage      = each.value.allocated_storage
  max_allocated_storage  = each.value.allocated_storage * 5
  storage_type           = "gp3"
  storage_encrypted      = true

  db_name                = each.value.name
  username               = each.value.username
  password               = each.value.password

  vpc_security_group_ids = [var.security_group_id]
  db_subnet_group_name   = var.db_subnet_group_name
  parameter_group_name   = aws_db_parameter_group.postgres[each.key].name

  backup_retention_period = var.backup_retention_period
  backup_window          = "03:00-04:00"
  maintenance_window     = "mon:04:00-mon:05:00"

  deletion_protection    = var.deletion_protection
  skip_final_snapshot    = false
  final_snapshot_identifier = "${var.environment}-yatrik-${each.key}-final-snapshot"

  performance_insights_enabled = var.performance_insights
  performance_insights_retention_period = 7

  monitoring_interval = 60
  monitoring_role_arn = aws_iam_role.rds_monitoring.arn

  enabled_cloudwatch_logs_exports = ["postgresql", "upgrade"]

  tags = {
    Environment = var.environment
    Service     = each.key
    Type        = "database"
  }
}

# Outputs
output "db_endpoints" {
  value = {
    for name, db in aws_db_instance.databases : name => db.endpoint
  }
}

output "db_read_replica_endpoints" {
  value = {}
  # Read replicas can be added if needed
}

output "db_arns" {
  value = {
    for name, db in aws_db_instance.databases : name => db.arn
  }
}

output "db_parameter_group_names" {
  value = {
    for name, pg in aws_db_parameter_group.postgres : name => pg.name
  }
}