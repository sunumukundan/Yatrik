package com.fleetapp.identity.service;

/**
 * Delivers a one-time password via WhatsApp.
 *
 * The OTP flow itself never depends on a provider: it hands the code to the sender and
 * keeps the hash-and-verify behaviour. Swapping providers (Twilio WhatsApp today, anything else
 * tomorrow) is therefore a change confined to the sender implementations.
 */
public interface WhatsAppSender {

    /**
     * Sends the OTP to the given phone number via WhatsApp.
     *
     * @throws IllegalStateException on failure so the caller can decide what to do — an
     *         undelivered OTP simply means the user never receives a code.
     */
    void send(String phone, String otp);
}