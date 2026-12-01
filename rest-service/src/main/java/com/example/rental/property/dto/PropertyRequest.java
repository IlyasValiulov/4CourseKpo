package com.example.rental.property.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.Map;

public record PropertyRequest(

        @NotBlank(message = "Название объявления обязательно")
        @Size(max = 200, message = "Название не должно превышать 200 символов")
        String title,

        @Size(max = 10000, message = "Описание не должно превышать 10000 символов")
        String description,

        @NotBlank(message = "Адрес обязателен")
        @Size(max = 500, message = "Адрес не должен превышать 500 символов")
        String address,

        @NotNull(message = "Укажите стоимость аренды за сутки")
        @DecimalMin(value = "0.01", message = "Стоимость должна быть больше нуля")
        BigDecimal pricePerDay,

        Map<
                @NotBlank(message = "Название характеристики не может быть пустым")
                @Size(max = 100) String,
                @NotBlank(message = "Значение характеристики не может быть пустым")
                @Size(max = 500) String
                > characteristics
) {
}
