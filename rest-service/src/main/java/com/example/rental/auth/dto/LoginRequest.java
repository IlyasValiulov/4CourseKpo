package com.example.rental.auth.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(

        @NotBlank(message = "Укажите имя пользователя или email")
        String login,

        @NotBlank(message = "Введите пароль")
        String password
) {
}
