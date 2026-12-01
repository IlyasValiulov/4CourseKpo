package com.example.rental.booking.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record BookingRequest(

        @NotNull(message = "Укажите дату заезда")
        LocalDate startDate,

        @NotNull(message = "Укажите дату выезда")
        LocalDate endDate
) {
}
