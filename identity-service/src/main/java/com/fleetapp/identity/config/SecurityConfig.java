package com.fleetapp.identity.config;

import com.fleetapp.identity.security.JwtAuthFilter;
import com.fleetapp.identity.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.boot.autoconfigure.security.SecurityProperties;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.AnonymousConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

import java.util.Arrays;

/**
 * Identity-service's security setup.
 *
 * Unlike the data-owning services, /auth/** is open — a caller has no token yet when
 * they are asking for one. Everything else still needs a token.
 */
@Configuration
@EnableMethodSecurity(securedEnabled = true, jsr250Enabled = true)
@EnableWebSecurity
public class SecurityConfig {

    /**
     * Define JwtService as a primary bean here to avoid duplicate beans from
     * CommonSecurityConfig (which may not be fully excluded by component scan).
     * This ensures both JwtAuthFilter and AuthService use the SAME JwtService instance.
     */
    @Bean
    @Primary
    public JwtService jwtService(@Value("${app.jwt.secret}") String secret,
                                  @Value("${app.jwt.access-token-minutes:30}") long accessTokenMinutes) {
        return new JwtService(secret, accessTokenMinutes);
    }

    @Bean
    public JwtAuthFilter jwtAuthFilter(JwtService jwtService) {
        return new JwtAuthFilter(jwtService);
    }

    /**
     * Spring Boot auto-registers any Filter bean as a servlet filter in addition to the
     * one wired into the security chain below. That copy runs before FilterChainProxy,
     * sets the authentication, and then SecurityContextHolderFilter resets the context
     * inside the chain — while the in-chain copy skips itself (OncePerRequestFilter),
     * so every authenticated request arrives at AuthorizationFilter unauthenticated
     * and is answered 401. Disable the servlet-level registration; the filter belongs
     * only inside the security chain.
     */
    @Bean
    public FilterRegistrationBean<JwtAuthFilter> jwtAuthFilterRegistration(JwtAuthFilter filter) {
        FilterRegistrationBean<JwtAuthFilter> registration = new FilterRegistrationBean<>(filter);
        registration.setEnabled(false);
        return registration;
    }

    @Bean
    public FilterRegistrationBean<CorsFilter> corsFilterRegistration(CorsFilter filter) {
        FilterRegistrationBean<CorsFilter> registration = new FilterRegistrationBean<>(filter);
        registration.setEnabled(false);
        return registration;
    }

    @Bean
    @Order(SecurityProperties.BASIC_AUTH_ORDER - 10)  // Ensure this filter chain takes precedence
    public SecurityFilterChain filterChain(HttpSecurity http, JwtAuthFilter jwtAuthFilter,
                                           CorsConfigurationSource corsConfigurationSource) throws Exception {
        http
                .securityMatcher("/**")  // Explicitly match all paths
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .anonymous(AnonymousConfigurer::disable)  // Disable anonymous auth - JWT is stateless
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(org.springframework.http.HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/auth/**", "/actuator/health", "/error").permitAll()
                        .anyRequest().authenticated())
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(401);
                            response.setHeader("WWW-Authenticate", "Bearer");
                            response.setContentType("application/json");
                            response.getWriter().write("{\"timestamp\":\"" + java.time.Instant.now()
                                    + "\",\"error\":\"Missing, invalid or expired access token\"}");
                        })
                        // 403, not 401: the caller is authenticated but lacks the role.
                        // A 401 would make clients refresh/log out needlessly.
                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            response.setStatus(403);
                            response.setContentType("application/json");
                            response.getWriter().write("{\"timestamp\":\"" + java.time.Instant.now()
                                    + "\",\"error\":\"Access denied\"}");
                        }))
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${spring.web.cors.allowed-origins:http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:3000,http://localhost:8081,http://10.0.2.2:8080,http://10.0.2.2:8081,capacitor://localhost,file://}") String allowedOrigins,
            @Value("${spring.web.cors.allowed-methods:GET,POST,PUT,DELETE,OPTIONS,PATCH}") String allowedMethods,
            @Value("${spring.web.cors.allowed-headers:*}") String allowedHeaders,
            @Value("${spring.web.cors.allow-credentials:true}") boolean allowCredentials,
            @Value("${spring.web.cors.max-age:3600}") long maxAge) {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(Arrays.stream(allowedOrigins.split(","))
            .map(String::trim)
            // Placeholder defaults in application.yml may be wrapped in quotes.
            .map(origin -> origin.replaceAll("^\"|\"$", ""))
            .filter(origin -> !origin.isEmpty())
            .toList());
        configuration.setAllowedMethods(Arrays.stream(allowedMethods.split(","))
            .map(String::trim)
            .filter(method -> !method.isEmpty())
            .toList());
        configuration.setAllowedHeaders(Arrays.stream(allowedHeaders.split(","))
            .map(String::trim)
            .filter(header -> !header.isEmpty())
            .toList());
        configuration.setAllowCredentials(allowCredentials);
        configuration.setMaxAge(maxAge);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public CorsFilter corsFilter(CorsConfigurationSource corsConfigurationSource) {
        return new CorsFilter(corsConfigurationSource);
    }

    /** Used for OTP hashes. Not for refresh tokens — see TokenHasher. */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
