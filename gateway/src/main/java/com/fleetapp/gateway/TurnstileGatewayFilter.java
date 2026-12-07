package com.fleetapp.gateway;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.Map;

/**
 * Verifies Cloudflare Turnstile tokens at the Gateway level for /auth/otp/request.
 *
 * This filter runs before the request is forwarded to the identity-service,
 * providing bot protection at the edge without requiring the identity-service
 * to be publicly accessible for Turnstile verification.
 *
 * Configuration:
 * - Set TURNSTILE_SECRET_KEY to enable (empty = disabled for dev)
 * - The filter only applies to POST /auth/otp/request
 * - Validates the cf-turnstile-response header with Cloudflare
 */
@Slf4j
@Component
public class TurnstileGatewayFilter implements GlobalFilter, Ordered {

    private static final String TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
    private static final String TURNSTILE_HEADER = "cf-turnstile-response";
    private static final String TARGET_PATH = "/auth/otp/request";

    private final String secretKey;
    private final WebClient webClient;

    public TurnstileGatewayFilter(
            @Value("${app.turnstile.secret-key:}") String secretKey) {
        this.secretKey = secretKey;
        this.webClient = WebClient.builder()
                .baseUrl(TURNSTILE_VERIFY_URL)
                .build();
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String path = exchange.getRequest().getURI().getPath();
        String method = exchange.getRequest().getMethod().name();

        // Only apply to POST /auth/otp/request
        if (!"POST".equals(method) || !TARGET_PATH.equals(path)) {
            return chain.filter(exchange);
        }

        // If secret key not configured, skip verification (dev mode)
        if (secretKey == null || secretKey.isBlank()) {
            log.debug("Turnstile secret key not configured, skipping verification (dev mode)");
            return chain.filter(exchange);
        }

        // Extract Turnstile token from header
        String turnstileToken = exchange.getRequest().getHeaders().getFirst(TURNSTILE_HEADER);
        if (turnstileToken == null || turnstileToken.isBlank()) {
            log.warn("Turnstile token missing for {}", path);
            return respondWithError(exchange, HttpStatus.BAD_REQUEST, "Turnstile token is required");
        }

        // Extract client IP
        String remoteIp = getClientIp(exchange);

        // Verify with Cloudflare
        return verifyTurnstile(turnstileToken, remoteIp)
                .flatMap(success -> {
                    if (success) {
                        return chain.filter(exchange);
                    } else {
                        log.warn("Turnstile verification failed for {} from {}", path, remoteIp);
                        return respondWithError(exchange, HttpStatus.BAD_REQUEST, "Turnstile verification failed");
                    }
                })
                .onErrorResume(e -> {
                    log.error("Turnstile verification error: {}", e.getMessage(), e);
                    return respondWithError(exchange, HttpStatus.BAD_GATEWAY, "Turnstile verification unavailable");
                });
    }

    private Mono<Boolean> verifyTurnstile(String token, String remoteIp) {
        return webClient.post()
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .bodyValue(Map.of(
                        "secret", secretKey,
                        "response", token,
                        "remoteip", remoteIp != null ? remoteIp : ""
                ))
                .retrieve()
                .bodyToMono(Map.class)
                .map(response -> {
                    if (response == null) {
                        return false;
                    }
                    Boolean success = (Boolean) response.get("success");
                    if (success == null || !success) {
                        Object errorCodes = response.get("error-codes");
                        log.warn("Turnstile verification failed: {}", errorCodes);
                        return false;
                    }
                    return true;
                });
    }

    private String getClientIp(ServerWebExchange exchange) {
        String xfHeader = exchange.getRequest().getHeaders().getFirst("X-Forwarded-For");
        if (xfHeader != null && !xfHeader.isBlank()) {
            return xfHeader.split(",")[0].trim();
        }
        String xRealIp = exchange.getRequest().getHeaders().getFirst("X-Real-IP");
        if (xRealIp != null && !xRealIp.isBlank()) {
            return xRealIp;
        }
        var remoteAddress = exchange.getRequest().getRemoteAddress();
        if (remoteAddress != null && remoteAddress.getAddress() != null) {
            return remoteAddress.getAddress().getHostAddress();
        }
        return "unknown";
    }

    private Mono<Void> respondWithError(ServerWebExchange exchange, HttpStatus status, String message) {
        exchange.getResponse().setStatusCode(status);
        exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);
        String body = "{\"error\": \"" + message + "\"}";
        return exchange.getResponse().writeWith(Mono.just(
                exchange.getResponse().bufferFactory().wrap(body.getBytes())
        ));
    }

    @Override
    public int getOrder() {
        // Run before the request is routed to the backend
        return Ordered.HIGHEST_PRECEDENCE + 1;
    }
}