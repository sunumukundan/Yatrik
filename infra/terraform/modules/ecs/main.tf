# ECS Module for Yatrik Fleet Platform

# Data source for current region
data "aws_region" "current" {}

# ECS Cluster
resource "aws_ecs_cluster" "main" {
  name = "${var.environment}-yatrik-cluster"

  setting {
    name  = "containerInsights"
    value = "enabled"
  }

  configuration {
    execute_command_configuration {
      logging = "OVERRIDE"
      log_configuration {
        cloud_watch_log_group_name = aws_cloudwatch_log_group.ecs_exec.name
      }
    }
  }

  tags = {
    Environment = var.environment
  }
}

# CloudWatch Log Group for ECS Exec
resource "aws_cloudwatch_log_group" "ecs_exec" {
  name              = "/aws/ecs/${var.environment}-yatrik-exec"
  retention_in_days = 30
}

# CloudWatch Log Groups for each service
resource "aws_cloudwatch_log_group" "services" {
  for_each = var.services

  name              = "/aws/ecs/${var.environment}-yatrik-${each.key}"
  retention_in_days = 30

  tags = {
    Environment = var.environment
    Service     = each.key
  }
}

# IAM Role for ECS Task Execution
resource "aws_iam_role" "ecs_task_execution" {
  name = "${var.environment}-yatrik-ecs-task-execution"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = "sts:AssumeRole"
      Effect = "Allow"
      Principal = {
        Service = "ecs-tasks.amazonaws.com"
      }
    }]
  })
}

resource "aws_iam_role_policy_attachment" "ecs_task_execution" {
  role       = aws_iam_role.ecs_task_execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

# Additional permissions for Secrets Manager
resource "aws_iam_policy" "ecs_secrets" {
  name = "${var.environment}-yatrik-ecs-secrets"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = [
        "secretsmanager:GetSecretValue",
        "secretsmanager:DescribeSecret"
      ]
      Effect   = "Allow"
      Resource = [
        for secret_arn in var.secrets_arns.db_secrets : secret_arn,
        var.secrets_arns.app_secrets
      ]
    }]
  })
}

resource "aws_iam_role_policy_attachment" "ecs_secrets" {
  role       = aws_iam_role.ecs_task_execution.name
  policy_arn = aws_iam_policy.ecs_secrets.arn
}

# IAM Role for ECS Tasks (task role)
resource "aws_iam_role" "ecs_task" {
  name = "${var.environment}-yatrik-ecs-task"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = "sts:AssumeRole"
      Effect = "Allow"
      Principal = {
        Service = "ecs-tasks.amazonaws.com"
      }
    }]
  })
}

# Task Definitions
resource "aws_ecs_task_definition" "services" {
  for_each = var.services

  family                   = "${var.environment}-yatrik-${each.key}"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = each.value.cpu
  memory                   = each.value.memory
  execution_role_arn       = aws_iam_role.ecs_task_execution.arn
  task_role_arn            = aws_iam_role.ecs_task.arn

  # Container definition
  container_definitions = jsonencode([{
    name      = each.key
    image     = var.ecr_repositories[each.key]
    cpu       = each.value.cpu
    memory    = each.value.memory
    essential = true

    portMappings = [{
      containerPort = each.value.container_port
      protocol      = "tcp"
    }]

    environment = [
      for key, value in each.value.env_vars : {
        name  = key
        value = value
      }
    ]

    secrets = [
      for secret_name in each.value.secrets : {
        name      = secret_name
        valueFrom = var.secrets_arns.db_secrets[secret_name] != "" ? var.secrets_arns.db_secrets[secret_name] : var.secrets_arns.app_secrets
      }
    ]

    logConfiguration = {
      logDriver = "awslogs"
      options = {
        "awslogs-group"         = "/aws/ecs/${var.environment}-yatrik-${each.key}"
        "awslogs-region"        = data.aws_region.current.name
        "awslogs-stream-prefix" = "ecs"
      }
    }

    healthCheck = {
      command  = ["CMD-SHELL", "curl -f http://localhost:${each.value.container_port}${each.value.health_path} || exit 1"]
      interval = 30
      timeout  = 10
      retries  = 3
      startPeriod = 60
    }

    ulimits = [{
      name      = "nofile"
      softLimit = 65536
      hardLimit = 65536
    }]

    readonlyRootFilesystem = true
    tmpfs = [{
      containerPath = "/tmp"
      size          = 256
      mountOptions  = ["noexec", "nosuid"]
    }]
  }])

  tags = {
    Environment = var.environment
    Service     = each.key
  }
}

# ECS Services
resource "aws_ecs_service" "services" {
  for_each = var.services

  name            = "${var.environment}-yatrik-${each.key}"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.services[each.key].arn
  desired_count   = each.value.desired_count
  launch_type     = "FARGATE"

  network_configuration {
    subnets         = var.private_subnet_ids
    security_groups = [var.security_group_id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = each.value.target_group_arn != "" ? each.value.target_group_arn : null
    container_name   = each.key
    container_port   = each.value.container_port
  }

  deployment_controller {
    type = "ECS"
  }

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  deployment_maximum_percent         = 200
  deployment_minimum_healthy_percent = 50

  # Service connect for service discovery
  service_connect_configuration {
    enabled = true
    namespace = aws_service_discovery_private_dns_namespace.ecs.arn
  }

  tags = {
    Environment = var.environment
    Service     = each.key
  }
}

# Service Discovery Namespace
resource "aws_service_discovery_private_dns_namespace" "ecs" {
  name        = "${var.environment}.yatrik.local"
  vpc         = var.vpc_id
  description = "Service discovery for Yatrik platform"
}

# Service Discovery Services
resource "aws_service_discovery_service" "services" {
  for_each = var.services

  name              = each.key
  namespace_id      = aws_service_discovery_private_dns_namespace.ecs.id
  dns_config {
    namespace_id = aws_service_discovery_private_dns_namespace.ecs.id
    routing_policy = "MULTIVALUE"
    dns_records = [{
      type  = "A"
      ttl   = 60
    }]
  }
  health_check_custom_config {
    failure_threshold = 3
  }
}

# Outputs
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