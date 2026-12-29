# Route 53 Module for Yatrik Fleet Platform
# Manages the hosted zone and ACM certificate validation.
# ALB DNS records live in the separate `dns` module so that this module has no
# dependency on the ALB (the ALB depends on this module's certificate ARN).

# Hosted Zone (create if not exists, or import existing)
resource "aws_route53_zone" "main" {
  count = var.create_hosted_zone ? 1 : 0

  name = var.domain_name

  tags = {
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}

# Data source for existing hosted zone
data "aws_route53_zone" "existing" {
  count = var.create_hosted_zone ? 0 : 1

  name         = var.domain_name
  private_zone = false
}

# Effective hosted zone
locals {
  hosted_zone_id = var.create_hosted_zone ? aws_route53_zone.main[0].zone_id : data.aws_route53_zone.existing[0].zone_id
  hosted_zone_name_servers = var.create_hosted_zone ? aws_route53_zone.main[0].name_servers : data.aws_route53_zone.existing[0].name_servers
}

# ACM Certificate for HTTPS
resource "aws_acm_certificate" "main" {
  domain_name       = var.domain_name
  subject_alternative_names = var.subject_alternative_names
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }

  tags = {
    Environment = var.environment
    Domain      = var.domain_name
  }
}

# DNS validation records for ACM
resource "aws_route53_record" "cert_validation" {
  for_each = {
    for dvo in aws_acm_certificate.main.domain_validation_options :
    dvo.domain_name => {
      name   = dvo.resource_record_name
      type   = dvo.resource_record_type
      value  = dvo.resource_record_value
    }
  }

  zone_id = local.hosted_zone_id
  name    = each.value.name
  type    = each.value.type
  ttl     = 60
  records = [each.value.value]
}

# Certificate validation
resource "aws_acm_certificate_validation" "main" {
  certificate_arn         = aws_acm_certificate.main.arn
  validation_record_fqdns = [for record in aws_route53_record.cert_validation : record.fqdn]
}

# Outputs
output "hosted_zone_id" {
  value = local.hosted_zone_id
}

output "name_servers" {
  value = local.hosted_zone_name_servers
}

output "certificate_arn" {
  value = aws_acm_certificate_validation.main.certificate_arn
}

output "certificate_domain" {
  value = aws_acm_certificate.main.domain_name
}

output "certificate_sans" {
  value = aws_acm_certificate.main.subject_alternative_names
}