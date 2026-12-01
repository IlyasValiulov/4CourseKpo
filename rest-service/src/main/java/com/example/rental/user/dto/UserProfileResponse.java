package com.example.rental.user.dto;

import com.example.rental.user.User;

import java.time.LocalDateTime;

public record UserProfileResponse(
        Long id,
        String username,
        String firstName,
        String lastName,
        LocalDateTime createdAt
) {
    public static UserProfileResponse from(User user) {
        return new UserProfileResponse(
                user.getId(),
                user.getUsername(),
                user.getFirstName(),
                user.getLastName(),
                user.getCreatedAt()
        );
    }
}
