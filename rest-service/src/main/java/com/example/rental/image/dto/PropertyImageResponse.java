package com.example.rental.image.dto;

import java.time.LocalDateTime;

public record PropertyImageResponse(
        Long id,
        Long propertyId,
        String fileName,
        String url,
        LocalDateTime uploadedAt
) {
}
