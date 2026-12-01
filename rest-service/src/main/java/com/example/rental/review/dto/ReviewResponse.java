package com.example.rental.review.dto;

import java.time.LocalDateTime;

public record ReviewResponse(
        Long id,
        Long propertyId,
        Long userId,
        String username,
        String text,
        Integer rating,
        LocalDateTime createdAt
) {
}
