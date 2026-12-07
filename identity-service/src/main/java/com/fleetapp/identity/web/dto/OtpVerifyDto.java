package com.fleetapp.identity.web.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@JsonIgnoreProperties(ignoreUnknown = true)
public record OtpVerifyDto(
        @Email String email,
        String whatsapp,
        @NotBlank @Size(min = 4, max = 8) String otp,
        String name,
        String organisationName
) {
    public OtpVerifyDto {
        // Normalize WhatsApp number: strip all non-digit characters except leading +
        String normalizedWhatsApp = normalizePhone(whatsapp);

        // Validate normalized WhatsApp: 10-15 digits, optional leading +
        if (normalizedWhatsApp != null && !normalizedWhatsApp.isBlank()) {
            String digitsOnly = normalizedWhatsApp.startsWith("+") ? normalizedWhatsApp.substring(1) : normalizedWhatsApp;
            if (!digitsOnly.matches("^[0-9]{10,15}$")) {
                throw new IllegalArgumentException("Invalid WhatsApp number format: must be 10-15 digits with optional + prefix");
            }
        }

        boolean hasEmail = email != null && !email.isBlank();
        boolean hasWhatsApp = normalizedWhatsApp != null && !normalizedWhatsApp.isBlank();
        if (!hasEmail && !hasWhatsApp) {
            throw new IllegalArgumentException("Either email or WhatsApp number is required");
        }
        if (hasEmail && hasWhatsApp) {
            throw new IllegalArgumentException("Provide either email or WhatsApp number, not both");
        }
    }

    public String getPreferredIdentifier() {
        return email != null && !email.isBlank() ? email : normalizePhone(whatsapp);
    }

    public boolean isEmailAuthentication() {
        return email != null && !email.isBlank();
    }

    public boolean isWhatsAppAuthentication() {
        return whatsapp != null && !whatsapp.isBlank();
    }

    private static String normalizePhone(String phone) {
        if (phone == null || phone.isBlank()) return "";
        String digitsOnly = phone.replaceAll("[^0-9+]", "");
        if (digitsOnly.startsWith("+")) {
            return "+" + digitsOnly.substring(1).replaceAll("\\+", "");
        }
        return digitsOnly;
    }
}
