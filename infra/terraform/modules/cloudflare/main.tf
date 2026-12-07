# Cloudflare Module for Yatrik Fleet Platform
# Manages DNS records, WAF, page rules, and SSL/TLS settings

terraform {
  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.0"
    }
  }
}

provider "cloudflare" {
  api_token = var.cloudflare_api_token
}

# Zone (use existing zone)
data "cloudflare_zone" "main" {
  name = var.domain_name
}

# DNS Records for ALB
resource "cloudflare_record" "alb_apex" {
  zone_id = data.cloudflare_zone.main.id
  name    = "@"
  type    = "CNAME"
  value   = var.alb_dns_name
  ttl     = 1
  proxied = var.enable_proxy
  comment = "ALB apex domain - managed by Terraform"
}

resource "cloudflare_record" "alb_www" {
  count   = var.create_www_record ? 1 : 0
  zone_id = data.cloudflare_zone.main.id
  name    = "www"
  type    = "CNAME"
  value   = var.alb_dns_name
  ttl     = 1
  proxied = var.enable_proxy
  comment = "ALB www subdomain - managed by Terraform"
}

resource "cloudflare_record" "alb_api" {
  count   = var.create_api_subdomain ? 1 : 0
  zone_id = data.cloudflare_zone.main.id
  name    = "api"
  type    = "CNAME"
  value   = var.alb_dns_name
  ttl     = 1
  proxied = var.enable_proxy
  comment = "ALB api subdomain - managed by Terraform"
}

# Additional subdomains
resource "cloudflare_record" "additional_subdomains" {
  for_each = var.additional_subdomains

  zone_id = data.cloudflare_zone.main.id
  name    = each.key
  type    = "CNAME"
  value   = var.alb_dns_name
  ttl     = 1
  proxied = var.enable_proxy
  comment = "ALB ${each.key} subdomain - managed by Terraform"
}

# DNS record for ACME challenge (Let's Encrypt if not using ACM)
resource "cloudflare_record" "acme_challenge" {
  count = var.enable_letsencrypt ? 1 : 0

  zone_id = data.cloudflare_zone.main.id
  name    = "_acme-challenge"
  type    = "TXT"
  value   = var.acme_challenge_value
  ttl     = 300
  proxied = false
  comment = "ACME challenge for Let's Encrypt"
}

# SSL/TLS Settings
resource "cloudflare_ssl_settings" "main" {
  zone_id = data.cloudflare_zone.main.id

  # Full (strict) - requires valid cert on origin (ALB with ACM)
  ssl                     = var.enable_proxy ? "full_strict" : "off"
  min_tls_version         = "1.2"
  automatic_https_rewrites = "on"
  always_use_https        = var.enable_always_https

  # Enable HTTP/2 and HTTP/3
  http2                   = "on"
  http3                   = "on"
  zero_rtt                = "on"
}

# Edge Certificates
resource "cloudflare_certificate_pack" "edge" {
  count = var.enable_proxy && var.edge_certificate_type == "dedicated" ? 1 : 0

  zone_id = data.cloudflare_zone.main.id
  type    = "dedicated"
  hosts   = [var.domain_name, "*.${var.domain_name}"]
}

# WAF Rules
resource "cloudflare_waf_group" "managed_rules" {
  zone_id = data.cloudflare_zone.main.id

  # OWASP Managed Ruleset
  rule {
    id          = "managed-owasp"
    description = "OWASP Managed Ruleset"
    action      = "managed_challenge"
    enabled     = true
    sensitivity = "default"
  }

  # Cloudflare Managed Ruleset
  rule {
    id          = "managed-cloudflare"
    description = "Cloudflare Managed Ruleset"
    action      = "managed_challenge"
    enabled     = true
  }
}

# Custom WAF Rules for API protection
resource "cloudflare_waf_custom_rule" "api_protection" {
  count = var.enable_waf_custom_rules ? 1 : 0

  zone_id = data.cloudflare_zone.main.id
  name    = "API Rate Limiting"
  action  = "block"
  priority = 1
  enabled = true

  filter {
    expression = "(http.request.uri.path matches \"^/api/.*\" or http.request.uri.path matches \"^/auth/.*\") and http.request.method in {\"POST\"}"
  }

  rate_limit {
    counting_expression = "http.request.headers[\"cf-connecting-ip\"][0]"
    threshold           = var.api_rate_limit_threshold
    period              = 60
    mitigation_timeout  = 300
  }
}

# Rate limiting for OTP endpoints
resource "cloudflare_waf_custom_rule" "otp_rate_limit" {
  count = var.enable_waf_custom_rules ? 1 : 0

  zone_id = data.cloudflare_zone.main.id
  name    = "OTP Endpoint Rate Limiting"
  action  = "managed_challenge"
  priority = 2
  enabled = true

  filter {
    expression = "http.request.uri.path matches \"^/auth/otp/request\" and http.request.method == \"POST\""
  }

  rate_limit {
    counting_expression = "http.request.headers[\"cf-connecting-ip\"][0]"
    threshold           = var.otp_rate_limit_threshold
    period              = 300
    mitigation_timeout  = 900
  }
}

# Bot Management (if enterprise)
resource "cloudflare_bot_management" "main" {
  count = var.enable_bot_management ? 1 : 0

  zone_id = data.cloudflare_zone.main.id
  enabled = true

  # JS detection
  javascript_detection = true

  # Static resource protection
  static_resource_protection_enabled = true
  static_resource_protection_paths   = ["/static/", "/assets/", "/images/"]

  # ML-based detection
  ml_detection_enabled = true
}

# Page Rules
resource "cloudflare_page_rule" "api_cache_bypass" {
  count = var.enable_page_rules ? 1 : 0

  zone_id = data.cloudflare_zone.main.id
  target  = "api.${var.domain_name}/*"
  priority = 1
  status   = "active"

  actions {
    cache_level = "bypass"
  }
}

resource "cloudflare_page_rule" "static_assets_cache" {
  count = var.enable_page_rules ? 1 : 0

  zone_id = data.cloudflare_zone.main.id
  target  = "${var.domain_name}/assets/*"
  priority = 2
  status   = "active"

  actions {
    cache_level       = "cache_everything"
    edge_cache_ttl    = 31536000 # 1 year
    browser_cache_ttl = 31536000
  }
}

resource "cloudflare_page_rule" "www_redirect" {
  count = var.enable_page_rules && var.create_www_record ? 1 : 0

  zone_id = data.cloudflare_zone.main.id
  target  = "www.${var.domain_name}/*"
  priority = 3
  status   = "active"

  actions {
    forwarding_url {
      status_code = 301
      url         = "https://${var.domain_name}/\$1"
    }
  }
}

# Cache Rules (newer than page rules)
resource "cloudflare_cache_rule" "api_no_cache" {
  count = var.enable_cache_rules ? 1 : 0

  zone_id = data.cloudflare_zone.main.id
  name    = "No Cache for API"
  priority = 1

  match = "starts_with(http.request.uri.path, \"/api/\") or starts_with(http.request.uri.path, \"/auth/\")"

  actions {
    cache = false
  }
}

resource "cloudflare_cache_rule" "static_assets_long_cache" {
  count = var.enable_cache_rules ? 1 : 0

  zone_id = data.cloudflare_zone.main.id
  name    = "Long Cache for Static Assets"
  priority = 2

  match = "ends_with(http.request.uri.path, \".js\") or ends_with(http.request.uri.path, \".css\") or ends_with(http.request.uri.path, \".png\") or ends_with(http.request.uri.path, \".jpg\") or ends_with(http.request.uri.path, \".svg\") or ends_with(http.request.uri.path, \".woff2\")"

  actions {
    cache = true
    ttl   = 31536000
  }
}

# Turnstile Integration (for bot protection on forms)
resource "cloudflare_turnstile_widget" "main" {
  count = var.enable_turnstile ? 1 : 0

  zone_id = data.cloudflare_zone.main.id
  name    = "${var.environment}-yatrik-turnstile"
  domains = [var.domain_name]
  mode    = "managed"
}

# Outputs
output "zone_id" {
  value = data.cloudflare_zone.main.id
}

output "zone_name" {
  value = data.cloudflare_zone.main.name
}

output "ssl_mode" {
  value = cloudflare_ssl_settings.main.ssl
}