package com.example.rental.booking.dto;

import com.example.rental.booking.BookingStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record BookingResponse(
        Long id,
        Long propertyId,
        String propertyTitle,
        Long renterId,
        String renterUsername,
        LocalDate startDate,
        LocalDate endDate,
        BigDecimal totalPrice,
        BookingStatus status,
        LocalDateTime createdAt
) {
}
