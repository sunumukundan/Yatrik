# Route53 ALB DNS Records
#
# Kept separate from the route53 module to avoid a dependency cycle:
# route53 issues the ACM certificate (which the ALB needs), and these records
# point at the ALB (which needs the route53 outputs). Terraform can order the
# two modules only if neither references the other.

# Apex domain record
resource "aws_route53_record" "alb_apex" {
  zone_id = var.hosted_zone_id
  name    = var.domain_name
  type    = "A"

  alias {
    name                   = var.alb_dns_name
    zone_id                = var.alb_zone_id
    evaluate_target_health = true
  }
}

# WWW subdomain record
resource "aws_route53_record" "alb_www" {
  count = var.create_www_record ? 1 : 0

  zone_id = var.hosted_zone_id
  name    = "www.${var.domain_name}"
  type    = "A"

  alias {
    name                   = var.alb_dns_name
    zone_id                = var.alb_zone_id
    evaluate_target_health = true
  }
}

# API subdomain record (optional)
resource "aws_route53_record" "alb_api" {
  count = var.create_api_subdomain ? 1 : 0

  zone_id = var.hosted_zone_id
  name    = "api.${var.domain_name}"
  type    = "A"

  alias {
    name                   = var.alb_dns_name
    zone_id                = var.alb_zone_id
    evaluate_target_health = true
  }
}

# Additional subdomains
resource "aws_route53_record" "additional_subdomains" {
  for_each = var.additional_subdomains

  zone_id = var.hosted_zone_id
  name    = "${each.key}.${var.domain_name}"
  type    = "A"

  alias {
    name                   = var.alb_dns_name
    zone_id                = var.alb_zone_id
    evaluate_target_health = true
  }
}
