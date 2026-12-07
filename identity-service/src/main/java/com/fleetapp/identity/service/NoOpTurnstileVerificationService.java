package com.fleetapp.identity.service;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

/**
 * No-op Turnstile verification for development when Turnstile is disabled.
 * Selected when {@code app.turnstile.enabled} is not "true".
 */
@Service
@ConditionalOnProperty(name = "app.turnstile.enabled", havingValue = "false", matchIfMissing = true)
public class NoOpTurnstileVerificationService implements TurnstileVerificationService {

    @Override
    public void verify(String token, String remoteIp) {
        // No-op: Turnstile verification is disabled
        // In development mode, we skip the verification entirely
    }
}