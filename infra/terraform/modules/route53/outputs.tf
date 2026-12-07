# Route53 Module Outputs

output "hosted_zone_id" {
  value       = local.hosted_zone_id
  description = "Route53 hosted zone ID"
}

output "name_servers" {
  value       = local.hosted_zone_name_servers
  description = "Route53 name servers for delegation"
}

output "certificate_arn" {
  value       = aws_acm_certificate_validation.main.certificate_arn
  description = "Validated ACM certificate ARN"
}

output "certificate_domain" {
  value       = aws_acm_certificate.main.domain_name
  description = "Primary certificate domain"
}

output "certificate_sans" {
  value       = aws_acm_certificate.main.subject_alternative_names
  description = "Certificate subject alternative names"
}