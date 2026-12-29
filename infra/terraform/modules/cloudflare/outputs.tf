# Cloudflare Module Outputs

output "zone_id" {
  value       = data.cloudflare_zone.main.id
  description = "Cloudflare zone ID"
}

output "zone_name" {
  value       = data.cloudflare_zone.main.name
  description = "Cloudflare zone name"
}

output "ssl_mode" {
  value       = cloudflare_zone_settings_override.main.settings[0].ssl
  description = "SSL/TLS encryption mode"
}