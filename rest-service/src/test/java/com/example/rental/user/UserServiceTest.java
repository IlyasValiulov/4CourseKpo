package com.example.rental.user;

import com.example.rental.exception.BadRequestException;
import com.example.rental.exception.ResourceNotFoundException;
import com.example.rental.user.dto.ChangePasswordRequest;
import com.example.rental.user.dto.UpdateProfileRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private UserService userService;

    private User user;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setUsername("testuser");
        user.setEmail("test@example.com");
        user.setFirstName("John");
        user.setLastName("Doe");
        user.setPasswordHash("encoded-password");
    }

    @Test
    void getMyProfileShouldReturnUserProfile() {
        when(userRepository.findByUsernameIgnoreCase("testuser"))
                .thenReturn(Optional.of(user));

        var response = userService.getMyProfile("testuser");

        assertThat(response.username()).isEqualTo("testuser");
        assertThat(response.firstName()).isEqualTo("John");
        assertThat(response.lastName()).isEqualTo("Doe");
    }

    @Test
    void getMyProfileShouldFailWhenUserDoesNotExist() {
        when(userRepository.findByUsernameIgnoreCase("missing"))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() ->
                userService.getMyProfile("missing")
        ).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void updateProfileShouldNormalizeAndSaveData() {
        when(userRepository.findByUsernameIgnoreCase("testuser"))
                .thenReturn(Optional.of(user));
        when(userRepository.save(user)).thenReturn(user);

        var response = userService.updateProfile(
                "testuser",
                new UpdateProfileRequest(
                        " NEWUSER ",
                        " Jane ",
                        " Smith "
                )
        );

        assertThat(response.username()).isEqualTo("newuser");
        assertThat(response.firstName()).isEqualTo("Jane");
        assertThat(response.lastName()).isEqualTo("Smith");

        verify(userRepository).save(user);
    }

    @Test
    void updateProfileShouldRejectTakenUsername() {
        when(userRepository.findByUsernameIgnoreCase("testuser"))
                .thenReturn(Optional.of(user));
        when(userRepository.existsByUsernameIgnoreCaseAndIdNot(
                "anotheruser",
                null
        )).thenReturn(true);

        assertThatThrownBy(() -> userService.updateProfile(
                "testuser",
                new UpdateProfileRequest(
                        "anotheruser",
                        "Jane",
                        "Smith"
                )
        )).isInstanceOf(BadRequestException.class);

        verify(userRepository, never()).save(any());
    }

    @Test
    void updateProfileShouldNotCheckAvailabilityForSameUsername() {
        when(userRepository.findByUsernameIgnoreCase("testuser"))
                .thenReturn(Optional.of(user));
        when(userRepository.save(user)).thenReturn(user);

        userService.updateProfile(
                "testuser",
                new UpdateProfileRequest(
                        "TESTUSER",
                        "John",
                        "Doe"
                )
        );

        verify(userRepository, never())
                .existsByUsernameIgnoreCaseAndIdNot(anyString(), any());
    }

    @Test
    void changePasswordShouldUpdatePassword() {
        when(userRepository.findByUsernameIgnoreCase("testuser"))
                .thenReturn(Optional.of(user));
        when(passwordEncoder.matches(
                "old-password",
                "encoded-password"
        )).thenReturn(true);
        when(passwordEncoder.matches(
                "new-password",
                "encoded-password"
        )).thenReturn(false);
        when(passwordEncoder.encode("new-password"))
                .thenReturn("new-encoded-password");

        userService.changePassword(
                "testuser",
                new ChangePasswordRequest(
                        "old-password",
                        "new-password"
                )
        );

        assertThat(user.getPasswordHash())
                .isEqualTo("new-encoded-password");

        verify(userRepository).save(user);
    }

    @Test
    void changePasswordShouldRejectIncorrectCurrentPassword() {
        when(userRepository.findByUsernameIgnoreCase("testuser"))
                .thenReturn(Optional.of(user));
        when(passwordEncoder.matches(
                "wrong-password",
                "encoded-password"
        )).thenReturn(false);

        assertThatThrownBy(() -> userService.changePassword(
                "testuser",
                new ChangePasswordRequest(
                        "wrong-password",
                        "new-password"
                )
        )).isInstanceOf(BadRequestException.class);

        verify(passwordEncoder, never()).encode(anyString());
        verify(userRepository, never()).save(any());
    }

    @Test
    void changePasswordShouldRejectSamePassword() {
        when(userRepository.findByUsernameIgnoreCase("testuser"))
                .thenReturn(Optional.of(user));
        when(passwordEncoder.matches(
                "old-password",
                "encoded-password"
        )).thenReturn(true);

        when(passwordEncoder.matches(
                "old-password",
                "encoded-password"
        )).thenReturn(true);

        assertThatThrownBy(() -> userService.changePassword(
                "testuser",
                new ChangePasswordRequest(
                        "old-password",
                        "old-password"
                )
        )).isInstanceOf(BadRequestException.class);

        verify(passwordEncoder, never()).encode(anyString());
        verify(userRepository, never()).save(any());
    }

    @Test
    void getPublicProfileShouldReturnProfile() {
        when(userRepository.findById(10L))
                .thenReturn(Optional.of(user));

        var response = userService.getPublicProfile(10L);

        assertThat(response.username()).isEqualTo("testuser");
        assertThat(response.firstName()).isEqualTo("John");
    }

    @Test
    void getPublicProfileShouldFailWhenUserDoesNotExist() {
        when(userRepository.findById(10L))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() ->
                userService.getPublicProfile(10L)
        ).isInstanceOf(ResourceNotFoundException.class);
    }
}
