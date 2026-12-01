package com.example.rental.property.dto;

import com.example.rental.property.PropertySort;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PropertyFilterRequest(

        @Size(max = 200, message = "Поисковый запрос слишком длинный")
        String query,

        @DecimalMin(value = "0.0", message = "Минимальная цена не может быть отрицательной")
        BigDecimal minPrice,

        @DecimalMin(value = "0.0", message = "Максимальная цена не может быть отрицательной")
        BigDecimal maxPrice,

        LocalDate startDate,

        LocalDate endDate,

        PropertySort sort,

        @Min(value = 0, message = "Номер страницы не может быть отрицательным")
        Integer page,

        @Positive(message = "Размер страницы должен быть положительным")
        Integer size
) {
}
