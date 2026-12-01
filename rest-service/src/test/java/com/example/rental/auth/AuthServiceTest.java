package com.example.rental.auth;

import com.example.rental.auth.dto.AuthResponse;
import com.example.rental.auth.dto.LoginRequest;
import com.example.rental.auth.dto.RegisterRequest;
import com.example.rental.user.User;
import com.example.rental.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthService authService;

    private User user;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setUsername("testuser");
        user.setEmail("test@example.com");
        user.setPasswordHash("encoded-password");
    }

    @Test
    void registerShouldCreateUserAndReturnToken() {
        RegisterRequest request = new RegisterRequest(
                " testuser ",
                " TEST@example.com ",
                "password123",
                " John ",
                " Doe "
        );

        when(userRepository.existsByUsernameIgnoreCase("testuser"))
                .thenReturn(false);
        when(userRepository.existsByEmailIgnoreCase("test@example.com"))
                .thenReturn(false);
        when(passwordEncoder.encode("password123"))
                .thenReturn("encoded-password");
        when(userRepository.save(any(User.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtService.generateToken(any(User.class)))
                .thenReturn("jwt-token");
        when(jwtService.getExpirationSeconds())
                .thenReturn(3600L);

        AuthResponse response = authService.register(request);

        assertThat(response.token()).isEqualTo("jwt-token");
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.expiresIn()).isEqualTo(3600L);

        verify(userRepository).save(argThat(saved ->
                saved.getUsername().equals("testuser")
                        && saved.getEmail().equals("test@example.com")
                        && saved.getFirstName().equals("John")
                        && saved.getLastName().equals("Doe")
        ));
    }

    @Test
    void registerShouldNormalizeEmptyOptionalFields() {
        RegisterRequest request = new RegisterRequest(
                "testuser",
                "test@example.com",
                "password123",
                " ",
                null
        );

        when(userRepository.existsByUsernameIgnoreCase(anyString()))
                .thenReturn(false);
        when(userRepository.existsByEmailIgnoreCase(anyString()))
                .thenReturn(false);
        when(passwordEncoder.encode(anyString()))
                .thenReturn("encoded-password");
        when(userRepository.save(any(User.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(jwtService.generateToken(any(User.class)))
                .thenReturn("jwt-token");
        when(jwtService.getExpirationSeconds())
                .thenReturn(3600L);

        authService.register(request);

        verify(userRepository).save(argThat(saved ->
                saved.getFirstName() == null
                        && saved.getLastName() == null
        ));
    }

    @Test
    void registerShouldRejectExistingUsername() {
        when(userRepository.existsByUsernameIgnoreCase("testuser"))
                .thenReturn(true);

        assertThatThrownBy(() -> authService.register(new RegisterRequest(
                "testuser",
                "test@example.com",
                "password123",
                null,
                null
        )))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.CONFLICT));

        verify(userRepository, never()).save(any());
    }

    @Test
    void registerShouldRejectExistingEmail() {
        when(userRepository.existsByUsernameIgnoreCase("testuser"))
                .thenReturn(false);
        when(userRepository.existsByEmailIgnoreCase("test@example.com"))
                .thenReturn(true);

        assertThatThrownBy(() -> authService.register(new RegisterRequest(
                "testuser",
                "test@example.com",
                "password123",
                null,
                null
        )))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.CONFLICT));

        verify(userRepository, never()).save(any());
    }

    @Test
    void loginShouldAuthenticateByUsername() {
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "testuser",
                "testuser"
        )).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password123", "encoded-password"))
                .thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("jwt-token");
        when(jwtService.getExpirationSeconds()).thenReturn(3600L);

        AuthResponse response = authService.login(
                new LoginRequest(" testuser ", "password123")
        );

        assertThat(response.token()).isEqualTo("jwt-token");
        verify(passwordEncoder).matches("password123", "encoded-password");
    }

    @Test
    void loginShouldAuthenticateByEmail() {
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "test@example.com",
                "test@example.com"
        )).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password123", "encoded-password"))
                .thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("jwt-token");
        when(jwtService.getExpirationSeconds()).thenReturn(3600L);

        AuthResponse response = authService.login(
                new LoginRequest("test@example.com", "password123")
        );

        assertThat(response.token()).isEqualTo("jwt-token");
    }

    @Test
    void loginShouldRejectUnknownUser() {
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "unknown",
                "unknown"
        )).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(
                new LoginRequest("unknown", "password123")
        )).isInstanceOf(BadCredentialsException.class);

        verify(passwordEncoder, never()).matches(anyString(), anyString());
    }

    @Test
    void loginShouldRejectIncorrectPassword() {
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "testuser",
                "testuser"
        )).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong-password", "encoded-password"))
                .thenReturn(false);

        assertThatThrownBy(() -> authService.login(
                new LoginRequest("testuser", "wrong-password")
        )).isInstanceOf(BadCredentialsException.class);

        verify(jwtService, never()).generateToken(any());
    }
}
