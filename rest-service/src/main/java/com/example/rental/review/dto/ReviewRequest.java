package com.example.rental.review.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ReviewRequest(

        @NotBlank(message = "Текст отзыва не может быть пустым")
        @Size(
                min = 3,
                max = 5000,
                message = "Отзыв должен содержать от 3 до 5000 символов"
        )
        String text,

        @NotNull(message = "Необходимо указать оценку")
        @Min(value = 1, message = "Минимальная оценка — 1")
        @Max(value = 5, message = "Максимальная оценка — 5")
        Integer rating
) {
}
