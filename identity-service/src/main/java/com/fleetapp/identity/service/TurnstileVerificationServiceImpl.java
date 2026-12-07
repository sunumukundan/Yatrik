package com.fleetapp.identity.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.Map;

/**
 * Verifies Cloudflare Turnstile tokens.
 *
 * Cloudflare Turnstile is a free, privacy-friendly CAPTCHA alternative.
 * Configure via {@code app.turnstile.*} properties.
 *
 * To enable:
 * 1. Create a site at https://dash.cloudflare.com/ -> Turnstile
 * 2. Set app.turnstile.enabled=true
 * 3. Set app.turnstile.secret-key (from Turnstile dashboard)
 * 4. Add the Turnstile widget to your frontend
 */
@Service
@ConditionalOnProperty(name = "app.turnstile.enabled", havingValue = "true")
public class TurnstileVerificationServiceImpl implements TurnstileVerificationService {

    private static final String TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

    private final String secretKey;
    private final RestClient restClient;

    public TurnstileVerificationServiceImpl(
            @Value("${app.turnstile.secret-key}") String secretKey) {
        this.secretKey = secretKey;
        this.restClient = RestClient.create();
    }

    /**
     * Verifies a Turnstile token.
     *
     * @param token The token from the frontend (cf-turnstile-response)
     * @param remoteIp Optional client IP for additional verification
     * @throws IllegalStateException if verification fails
     */
    @Override
    public void verify(String token, String remoteIp) {
        if (secretKey == null || secretKey.isBlank()) {
            throw new IllegalStateException("Turnstile is enabled but secret-key is not configured");
        }
        if (token == null || token.isBlank()) {
            throw new IllegalStateException("Turnstile token is required");
        }

        try {
            var response = restClient.post()
                    .uri(TURNSTILE_VERIFY_URL)
                    .body(Map.of(
                            "secret", secretKey,
                            "response", token,
                            "remoteip", remoteIp != null ? remoteIp : ""
                    ))
                    .retrieve()
                    .body(Map.class);

            if (response == null) {
                throw new IllegalStateException("Turnstile verification failed: no response from server");
            }

            Boolean success = (Boolean) response.get("success");
            if (success == null || !success) {
                // Log the error codes for debugging
                Object errorCodes = response.get("error-codes");
                throw new IllegalStateException("Turnstile verification failed: " + errorCodes);
            }
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException("Turnstile verification error: " + e.getMessage(), e);
        }
    }
}