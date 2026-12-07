package com.fleetapp.identity.security;

import com.fleetapp.common.security.CurrentUser;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

/**
 * Identity-service's own filter.
 *
 * It differs from the shared one in two ways: the /auth/** endpoints are open, so
 * this filter does not need to publish a tenant context (there is no organisation
 * until the user logs in), and it uses this service's token ISSUER, which can both
 * sign and verify.
 *
 * Deliberately NOT a Spring bean: it is created by SecurityConfig as a bean,
 * so there's no circular dependency with SecurityConfig.
 */
public class JwtAuthFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthFilter.class);

    private final JwtService jwtService;

    public JwtAuthFilter(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,
                                     @NonNull HttpServletResponse response,
                                     @NonNull FilterChain chain) throws ServletException, IOException {

        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            log.debug("No Bearer token in request to {}", request.getRequestURI());
            chain.doFilter(request, response);
            return;
        }

        String token = header.substring(7);
        try {
            Claims claims = jwtService.parse(token);
            UUID userId = UUID.fromString(claims.getSubject());
            UUID organisationId = UUID.fromString(claims.get("org", String.class));
            String role = claims.get("role", String.class);
            log.debug("Parsed token for user {} with role {}", userId, role);

            CurrentUser.set(userId, organisationId, role, token);

            var auth = new UsernamePasswordAuthenticationToken(
                    userId,
                    null,
                    List.of(new SimpleGrantedAuthority("ROLE_" + role)));
            SecurityContextHolder.getContext().setAuthentication(auth);
            log.debug("Set authentication with authorities: {}", auth.getAuthorities());
        } catch (JwtException | IllegalArgumentException ex) {
            // Invalid/expired token: leave unauthenticated; downstream authorization rejects it.
            log.warn("Failed to parse JWT: {}", ex.getMessage());
            SecurityContextHolder.clearContext();
        }

        try {
            chain.doFilter(request, response);
        } finally {
            // Always clear — a ThreadLocal on a pooled Tomcat thread leaks across
            // requests otherwise, and the next request would inherit this identity.
            CurrentUser.clear();
        }
    }
}
