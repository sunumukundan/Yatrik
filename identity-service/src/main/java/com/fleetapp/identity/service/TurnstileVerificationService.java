package com.fleetapp.identity.service;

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
public interface TurnstileVerificationService {

    /**
     * Verifies a Turnstile token.
     *
     * @param token The token from the frontend (cf-turnstile-response)
     * @param remoteIp Optional client IP for additional verification
     * @throws IllegalStateException if verification fails
     */
    void verify(String token, String remoteIp);
}