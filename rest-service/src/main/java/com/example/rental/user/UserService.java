package com.example.rental.user;

import com.example.rental.exception.ResourceNotFoundException;
import com.example.rental.exception.BadRequestException;
import com.example.rental.user.dto.ChangePasswordRequest;
import com.example.rental.user.dto.UpdateProfileRequest;
import com.example.rental.user.dto.UserProfileResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public UserProfileResponse getMyProfile(String username) {
        User user = findUserByUsername(username);
        return UserProfileResponse.from(user);
    }

    @Transactional
    public UserProfileResponse updateProfile(
            String currentUsername,
            UpdateProfileRequest request
    ) {
        User user = findUserByUsername(currentUsername);

        String newUsername = request.username().trim().toLowerCase(Locale.ROOT);

        if (!user.getUsername().equalsIgnoreCase(newUsername)
                && userRepository.existsByUsernameIgnoreCaseAndIdNot(
                        newUsername,
                        user.getId()
                )) {
            throw new BadRequestException("Это имя пользователя уже занято");
        }

        user.setUsername(newUsername);
        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());

        User savedUser = userRepository.save(user);

        return UserProfileResponse.from(savedUser);
    }

    @Transactional
    public void changePassword(
            String username,
            ChangePasswordRequest request
    ) {
        User user = findUserByUsername(username);

        if (!passwordEncoder.matches(
                request.currentPassword(),
                user.getPasswordHash()
        )) {
            throw new BadRequestException("Текущий пароль указан неверно");
        }

        if (passwordEncoder.matches(
                request.newPassword(),
                user.getPasswordHash()
        )) {
            throw new BadRequestException(
                    "Новый пароль должен отличаться от текущего"
            );
        }

        user.setPasswordHash(
                passwordEncoder.encode(request.newPassword())
        );

        userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getPublicProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Пользователь не найден"
                ));

        return UserProfileResponse.from(user);
    }

    private User findUserByUsername(String username) {
        return userRepository.findByUsernameIgnoreCase(username)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Пользователь не найден"
                ));
    }
}
