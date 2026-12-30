package com.fleetapp.gateway;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsWebFilter;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

/**
 * CORS handling for the reactive gateway (edge).
 *
 * Reads the same SPRING_WEB_CORS_* env vars as the identity-service so a single
 * set of values in .env.prod drives the browser allowlist.
 */
@Configuration
public class GatewayCorsConfig {

    @Bean
    public CorsWebFilter corsWebFilter(
            @Value("${spring.web.cors.allowed-origins:http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:3000}")
            String allowedOrigins,
            @Value("${spring.web.cors.allowed-methods:GET,POST,PUT,DELETE,OPTIONS,PATCH}")
            String allowedMethods,
            @Value("${spring.web.cors.allowed-headers:*}")
            String allowedHeaders,
            @Value("${spring.web.cors.allow-credentials:true}")
            boolean allowCredentials,
            @Value("${spring.web.cors.max-age:3600}")
            long maxAge) {

        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOriginPatterns(splitCsv(allowedOrigins));
        config.setAllowedMethods(splitCsv(allowedMethods));
        config.setAllowedHeaders(splitCsv(allowedHeaders));
        config.setAllowCredentials(allowCredentials);
        config.setMaxAge(maxAge);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return new CorsWebFilter(source);
    }

    private static List<String> splitCsv(String value) {
        return Arrays.stream(value.split(","))
                .map(String::trim)
                .map(v -> v.replace("\"", ""))
                .filter(v -> !v.isEmpty())
                .toList();
    }
}
