package com.example.rental.property.dto;

import com.example.rental.property.Property;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;

public record PropertyResponse(
        Long id,
        String title,
        String description,
        String address,
        BigDecimal pricePerDay,
        Map<String, String> characteristics,
        Long ownerId,
        String ownerUsername
) {

    public static PropertyResponse from(Property property) {
        return new PropertyResponse(
                property.getId(),
                property.getTitle(),
                property.getDescription(),
                property.getAddress(),
                property.getPricePerDay(),
                new HashMap<>(property.getCharacteristics()),
                property.getOwner().getId(),
                property.getOwner().getUsername()
        );
    }
}
