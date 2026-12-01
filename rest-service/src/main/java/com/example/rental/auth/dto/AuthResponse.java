package com.example.rental.auth.dto;

public record AuthResponse(
        String token,
        String tokenType,
        long expiresIn
) {
}
