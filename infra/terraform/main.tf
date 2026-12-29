# Yatrik Fleet Platform - AWS Infrastructure
# Terraform configuration for production deployment

terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.0"
    }
    tls = {
      source  = "hashicorp/tls"
      version = "~> 4.0"
    }
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.0"
    }
  }

  backend "s3" {
    # Configure in environments/dev/backend.hcl or environments/prod/backend.hcl
    # bucket         = "yatrik-terraform-state"
    # key            = "prod/terraform.tfstate"
    # region         = "ap-south-1"
    # dynamodb_table = "yatrik-terraform-locks"
    # encrypt        = true
  }
}

provider "cloudflare" {
  api_token = var.cloudflare_api_token
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "yatrik"
      Environment = var.environment
      ManagedBy   = "terraform"
      Owner       = "platform-team"
    }
  }
}

# Random password for database passwords
resource "random_password" "db_passwords" {
  for_each = toset(["identity", "fleet", "trip", "ledger"])

  length  = 32
  special = false
}

# Random string for JWT secret
resource "random_password" "jwt_secret" {
  length  = 64
  special = false
}

# Random string for Turnstile secret (placeholder - replace with real one)
resource "random_password" "turnstile_secret" {
  length  = 32
  special = false
}

# Call modules
module "vpc" {
  source = "./modules/vpc"

  environment     = var.environment
  aws_region      = var.aws_region
  vpc_cidr        = var.vpc_cidr
  public_subnets  = var.public_subnets
  private_subnets = var.private_subnets
  db_subnets      = var.db_subnets
}

module "ecr" {
  source = "./modules/ecr"

  environment = var.environment
  service_names = [
    "identity-service",
    "gateway",
    "fleet-service",
    "trip-service",
    "ledger-service",
    "reporting-service",
    "frontend"
  ]
}

module "rds" {
  source = "./modules/rds"

  environment         = var.environment
  vpc_id              = module.vpc.vpc_id
  db_subnet_ids       = module.vpc.db_subnet_ids
  db_subnet_group_name = module.vpc.db_subnet_group_name
  security_group_id   = module.vpc.db_security_group_id

  # Database configurations
  databases = {
    identity = {
      name     = "identity"
      username = "identity"
      password = random_password.db_passwords["identity"].result
      instance_class = var.db_instance_class
      allocated_storage = var.db_allocated_storage
    }
    fleet = {
      name     = "fleet"
      username = "fleet"
      password = random_password.db_passwords["fleet"].result
      instance_class = var.db_instance_class
      allocated_storage = var.db_allocated_storage
    }
    trip = {
      name     = "trip"
      username = "trip"
      password = random_password.db_passwords["trip"].result
      instance_class = var.db_instance_class
      allocated_storage = var.db_allocated_storage
    }
    ledger = {
      name     = "ledger"
      username = "ledger"
      password = random_password.db_passwords["ledger"].result
      instance_class = var.db_instance_class
      allocated_storage = var.db_allocated_storage
    }
  }

  backup_retention_period = var.db_backup_retention_period
  deletion_protection     = var.db_deletion_protection
  performance_insights    = var.db_performance_insights
}

module "secrets" {
  source = "./modules/secrets"

  environment = var.environment

  # Database secrets
  db_secrets = {
    identity = {
      host     = module.rds.db_endpoints["identity"]
      port     = 5432
      username = "identity"
      password = random_password.db_passwords["identity"].result
      name     = "identity"
    }
    fleet = {
      host     = module.rds.db_endpoints["fleet"]
      port     = 5432
      username = "fleet"
      password = random_password.db_passwords["fleet"].result
      name     = "fleet"
    }
    trip = {
      host     = module.rds.db_endpoints["trip"]
      port     = 5432
      username = "trip"
      password = random_password.db_passwords["trip"].result
      name     = "trip"
    }
    ledger = {
      host     = module.rds.db_endpoints["ledger"]
      port     = 5432
      username = "ledger"
      password = random_password.db_passwords["ledger"].result
      name     = "ledger"
    }
  }

  # Application secrets
  app_secrets = {
    jwt_secret        = random_password.jwt_secret.result
    turnstile_secret  = var.turnstile_secret_key != "" ? var.turnstile_secret_key : random_password.turnstile_secret.result
    twilio_account_sid = var.twilio_account_sid
    twilio_auth_token  = var.twilio_auth_token
    twilio_whatsapp_from = var.twilio_whatsapp_from
    smtp_host          = var.smtp_host
    smtp_port          = var.smtp_port
    smtp_username      = var.smtp_username
    smtp_password      = var.smtp_password
    smtp_from          = var.smtp_from
    super_admin_password = var.super_admin_password
  }
}

module "alb" {
  source = "./modules/alb"

  environment       = var.environment
  vpc_id            = module.vpc.vpc_id
  public_subnet_ids = module.vpc.public_subnet_ids
  security_group_id = module.vpc.alb_security_group_id

  # ACM certificate ARN for HTTPS (from Route53 module if domain configured, else from variable)
  certificate_arn = var.domain_name != "" ? module.route53[0].certificate_arn : var.acm_certificate_arn

  # Target groups for each service
  target_groups = {
    gateway = {
      port        = 8080
      protocol    = "HTTP"
      health_path = "/actuator/health"
    }
  }
}

module "ecs" {
  source = "./modules/ecs"

  environment       = var.environment
  vpc_id            = module.vpc.vpc_id
  private_subnet_ids = module.vpc.private_subnet_ids
  security_group_id = module.vpc.ecs_security_group_id

  # ECR repositories
  ecr_repositories = module.ecr.repository_urls

  # ALB target group ARNs
  alb_target_group_arns = module.alb.target_group_arns

  # Secrets ARNs
  secrets_arns = module.secrets.secret_arns

  # Service configurations
  services = {
    identity-service = {
      cpu           = var.identity_service_cpu
      memory        = var.identity_service_memory
      desired_count = var.identity_service_desired_count
      container_port = 8096
      health_path   = "/actuator/health"
      env_vars = {
        SPRING_PROFILES_ACTIVE = "docker"
        PORT_IDENTITY_SERVICE  = "8096"
      }
      secrets = [
        "identity-db",
        "app-secrets"
      ]
    }
    gateway = {
      cpu           = var.gateway_cpu
      memory        = var.gateway_memory
      desired_count = var.gateway_desired_count
      container_port = 8080
      health_path   = "/actuator/health"
      env_vars = {
        SPRING_PROFILES_ACTIVE = "docker"
        PORT_GATEWAY           = "8080"
      }
      secrets = [
        "app-secrets"
      ]
      target_group_arn = module.alb.target_group_arns["gateway"]
    }
    fleet-service = {
      cpu           = var.fleet_service_cpu
      memory        = var.fleet_service_memory
      desired_count = var.fleet_service_desired_count
      container_port = 8082
      health_path   = "/actuator/health"
      env_vars = {
        SPRING_PROFILES_ACTIVE = "docker"
        PORT_FLEET_SERVICE     = "8082"
      }
      secrets = [
        "fleet-db",
        "app-secrets"
      ]
    }
    trip-service = {
      cpu           = var.trip_service_cpu
      memory        = var.trip_service_memory
      desired_count = var.trip_service_desired_count
      container_port = 8083
      health_path   = "/actuator/health"
      env_vars = {
        SPRING_PROFILES_ACTIVE = "docker"
        PORT_TRIP_SERVICE      = "8083"
      }
      secrets = [
        "trip-db",
        "app-secrets"
      ]
    }
    ledger-service = {
      cpu           = var.ledger_service_cpu
      memory        = var.ledger_service_memory
      desired_count = var.ledger_service_desired_count
      container_port = 8084
      health_path   = "/actuator/health"
      env_vars = {
        SPRING_PROFILES_ACTIVE = "docker"
        PORT_LEDGER_SERVICE    = "8084"
      }
      secrets = [
        "ledger-db",
        "app-secrets"
      ]
    }
    reporting-service = {
      cpu           = var.reporting_service_cpu
      memory        = var.reporting_service_memory
      desired_count = var.reporting_service_desired_count
      container_port = 8085
      health_path   = "/actuator/health"
      env_vars = {
        SPRING_PROFILES_ACTIVE = "docker"
        PORT_REPORTING_SERVICE = "8085"
      }
      secrets = [
        "app-secrets"
      ]
    }
    frontend = {
      cpu           = var.frontend_cpu
      memory        = var.frontend_memory
      desired_count = var.frontend_desired_count
      container_port = 8080
      health_path   = "/health"
      env_vars = {
        VITE_API_BASE_URL = ""
      }
      secrets = []
    }
  }
}

module "monitoring" {
  source = "./modules/monitoring"

  environment           = var.environment
  cluster_name          = module.ecs.cluster_name
  service_names         = keys(module.ecs.service_arns)
  alb_arn               = module.alb.alb_arn
  alb_target_group_arns = module.alb.target_group_arns
  rds_endpoints         = module.rds.db_endpoints
  private_subnet_ids                 = module.vpc.private_subnet_ids
  synthetics_security_group_id       = module.vpc.ecs_security_group_id
  alarm_email           = var.alarm_email
}

# Route53 - Domain, ACM Certificate (only when a domain is configured)
module "route53" {
  source = "./modules/route53"
  count  = var.domain_name != "" ? 1 : 0

  environment               = var.environment
  domain_name               = var.domain_name
  create_hosted_zone        = var.create_hosted_zone
  subject_alternative_names = var.subject_alternative_names
}

# Route53 A records for the ALB, unless Cloudflare manages DNS for the zone.
# Separate module: route53 creates the certificate the ALB needs, so route53
# must not depend on the ALB.
module "dns" {
  source = "./modules/dns"
  count  = var.domain_name != "" && !var.enable_cloudflare ? 1 : 0

  hosted_zone_id        = module.route53[0].hosted_zone_id
  domain_name           = var.domain_name
  alb_dns_name          = module.alb.alb_dns_name
  alb_zone_id           = module.alb.alb_zone_id
  create_www_record     = var.create_www_record
  create_api_subdomain  = var.create_api_subdomain
}

# Cloudflare - DNS proxy, SSL, Turnstile (optional, requires an API token)
module "cloudflare" {
  source = "./modules/cloudflare"
  count  = var.domain_name != "" && var.enable_cloudflare ? 1 : 0

  environment                    = var.environment
  domain_name                    = var.domain_name
  cloudflare_account_id          = var.cloudflare_account_id
  cloudflare_api_token           = var.cloudflare_api_token
  alb_dns_name                   = module.alb.alb_dns_name
  enable_proxy                   = var.cloudflare_enable_proxy
  create_www_record              = var.create_www_record
  create_api_subdomain           = var.create_api_subdomain
  enable_waf_custom_rules        = var.cloudflare_enable_waf
  otp_rate_limit_threshold       = var.cloudflare_otp_rate_limit
  api_rate_limit_threshold       = var.cloudflare_api_rate_limit
  enable_bot_management          = var.cloudflare_enable_bot_management
  enable_turnstile               = true
}