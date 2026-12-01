package com.example.rental.auth;

import com.example.rental.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private static final String SECRET =
            "test-secret-key-for-jwt-service-at-least-32-bytes";

    private JwtService jwtService;

    private User user;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService(SECRET, 3_600_000L);

        user = new User();
        user.setUsername("testuser");
    }

    @Test
    void generateTokenShouldCreateValidToken() {
        String token = jwtService.generateToken(user);

        assertThat(token).isNotBlank();
        assertThat(jwtService.extractUsername(token))
                .isEqualTo("testuser");
    }

    @Test
    void extractUsernameShouldReturnSubject() {
        String token = jwtService.generateToken(user);

        assertThat(jwtService.extractUsername(token))
                .isEqualTo(user.getUsername());
    }

    @Test
    void isTokenValidShouldReturnTrueForCorrectUsername() {
        String token = jwtService.generateToken(user);

        assertThat(jwtService.isTokenValid(token, "testuser"))
                .isTrue();
    }

    @Test
    void isTokenValidShouldReturnFalseForDifferentUsername() {
        String token = jwtService.generateToken(user);

        assertThat(jwtService.isTokenValid(token, "anotheruser"))
                .isFalse();
    }

    @Test
    void isTokenValidShouldReturnFalseForMalformedToken() {
        assertThat(jwtService.isTokenValid("invalid-token", "testuser"))
                .isFalse();
    }

    @Test
    void isTokenValidShouldReturnFalseForTokenSignedWithAnotherKey() {
        JwtService anotherService = new JwtService(
                "another-test-secret-key-for-jwt-service-32-bytes",
                3_600_000L
        );

        String token = anotherService.generateToken(user);

        assertThat(jwtService.isTokenValid(token, "testuser"))
                .isFalse();
    }

    @Test
    void getExpirationSecondsShouldReturnExpirationInSeconds() {
        assertThat(jwtService.getExpirationSeconds())
                .isEqualTo(3600L);
    }

    @Test
    void getExpirationSecondsShouldDiscardMillisecondsRemainder() {
        JwtService service = new JwtService(SECRET, 3_650_000L);

        assertThat(service.getExpirationSeconds())
                .isEqualTo(3650L);
    }
}
