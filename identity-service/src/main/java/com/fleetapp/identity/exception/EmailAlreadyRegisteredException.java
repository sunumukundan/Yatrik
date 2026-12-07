package com.fleetapp.identity.exception;

/**
 * Thrown when attempting to signup with an email that's already registered.
 * Returns 409 to properly signal conflict to the client.
 */
public class EmailAlreadyRegisteredException extends RuntimeException {

    public EmailAlreadyRegisteredException() {
        super("Email already registered");
    }
}