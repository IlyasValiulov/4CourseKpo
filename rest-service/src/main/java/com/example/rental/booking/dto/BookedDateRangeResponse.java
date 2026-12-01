package com.example.rental.booking.dto;

import java.time.LocalDate;

public record BookedDateRangeResponse(
        LocalDate startDate,
        LocalDate endDate
) {
}
