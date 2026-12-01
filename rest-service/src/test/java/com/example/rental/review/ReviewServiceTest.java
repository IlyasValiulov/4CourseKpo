package com.example.rental.review;

import com.example.rental.booking.BookingRepository;
import com.example.rental.property.Property;
import com.example.rental.property.PropertyRepository;
import com.example.rental.review.dto.ReviewRequest;
import com.example.rental.user.User;
import com.example.rental.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReviewServiceTest {

    @Mock
    private ReviewRepository reviewRepository;

    @Mock
    private PropertyRepository propertyRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private BookingRepository bookingRepository;

    @InjectMocks
    private ReviewService reviewService;

    private User owner;
    private User renter;
    private Property property;

    @BeforeEach
    void setUp() {
        owner = new User();
        owner.setUsername("owner");
        ReflectionTestUtils.setField(owner, "id", 1L);

        renter = new User();
        renter.setUsername("renter");
        ReflectionTestUtils.setField(renter, "id", 2L);

        property = new Property();
        property.setOwner(owner);
        property.setTitle("Apartment");
        property.setActive(true);
    }

    @Test
    void createReviewShouldSaveReviewAfterCompletedBooking() {
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "renter", "renter"
        )).thenReturn(Optional.of(renter));
        when(propertyRepository.findByIdAndActiveTrue(10L))
                .thenReturn(Optional.of(property));
        when(bookingRepository.existsCompletedBookingForReview(
                eq(10L), eq(2L), any()
        )).thenReturn(true);
        when(reviewRepository.existsByPropertyIdAndUserId(10L, 2L))
                .thenReturn(false);
        when(reviewRepository.save(any(Review.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var response = reviewService.createReview(
                10L,
                new ReviewRequest("  Great apartment  ", 5),
                "renter"
        );

        assertThat(response.text()).isEqualTo("Great apartment");
        assertThat(response.rating()).isEqualTo(5);

        verify(reviewRepository).save(argThat(review ->
                review.getText().equals("Great apartment")
                        && review.getRating() == 5
                        && review.getUser().equals(renter)
                        && review.getProperty().equals(property)
        ));
    }

    @Test
    void createReviewShouldRejectMissingUser() {
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "missing", "missing"
        )).thenReturn(Optional.empty());

        assertThatThrownBy(() -> reviewService.createReview(
                10L,
                new ReviewRequest("Good apartment", 5),
                "missing"
        )).isInstanceOf(ResponseStatusException.class);

        verifyNoInteractions(propertyRepository, bookingRepository);
    }

    @Test
    void createReviewShouldRejectMissingProperty() {
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "renter", "renter"
        )).thenReturn(Optional.of(renter));
        when(propertyRepository.findByIdAndActiveTrue(10L))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> reviewService.createReview(
                10L,
                new ReviewRequest("Good apartment", 5),
                "renter"
        ))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void createReviewShouldRejectOwnerReviewingOwnProperty() {
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "owner", "owner"
        )).thenReturn(Optional.of(owner));
        when(propertyRepository.findByIdAndActiveTrue(10L))
                .thenReturn(Optional.of(property));

        assertThatThrownBy(() -> reviewService.createReview(
                10L,
                new ReviewRequest("Good apartment", 5),
                "owner"
        ))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.BAD_REQUEST));

        verifyNoInteractions(bookingRepository);
        verify(reviewRepository, never()).save(any());
    }

    @Test
    void createReviewShouldRequireCompletedBooking() {
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "renter", "renter"
        )).thenReturn(Optional.of(renter));
        when(propertyRepository.findByIdAndActiveTrue(10L))
                .thenReturn(Optional.of(property));
        when(bookingRepository.existsCompletedBookingForReview(
                eq(10L), eq(2L), any()
        )).thenReturn(false);

        assertThatThrownBy(() -> reviewService.createReview(
                10L,
                new ReviewRequest("Good apartment", 5),
                "renter"
        ))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.FORBIDDEN));

        verify(reviewRepository, never()).save(any());
    }

    @Test
    void createReviewShouldRejectDuplicateReview() {
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "renter", "renter"
        )).thenReturn(Optional.of(renter));
        when(propertyRepository.findByIdAndActiveTrue(10L))
                .thenReturn(Optional.of(property));
        when(bookingRepository.existsCompletedBookingForReview(
                eq(10L), eq(2L), any()
        )).thenReturn(true);
        when(reviewRepository.existsByPropertyIdAndUserId(10L, 2L))
                .thenReturn(true);

        assertThatThrownBy(() -> reviewService.createReview(
                10L,
                new ReviewRequest("Good apartment", 5),
                "renter"
        ))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.CONFLICT));

        verify(reviewRepository, never()).save(any());
    }

    @Test
    void getPropertyReviewsShouldReturnPage() {
        when(propertyRepository.existsByIdAndActiveTrue(10L))
                .thenReturn(true);
        when(reviewRepository.findAllByPropertyIdOrderByCreatedAtDesc(
                10L, PageRequest.of(0, 10)
        )).thenReturn(Page.empty());

        Page<?> result = reviewService.getPropertyReviews(10L, 0, 10);

        assertThat(result).isEmpty();
    }

    @Test
    void getPropertyReviewsShouldRejectMissingProperty() {
        when(propertyRepository.existsByIdAndActiveTrue(10L))
                .thenReturn(false);

        assertThatThrownBy(() ->
                reviewService.getPropertyReviews(10L, 0, 10)
        )
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void getPropertyReviewsShouldRejectInvalidPagination() {
        assertBadRequest(() ->
                reviewService.getPropertyReviews(10L, -1, 10)
        );

        assertBadRequest(() ->
                reviewService.getPropertyReviews(10L, 0, 101)
        );

        verifyNoInteractions(propertyRepository, reviewRepository);
    }

    @Test
    void deleteReviewShouldDeleteOwnReview() {
        Review review = new Review();
        review.setUser(renter);

        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "renter", "renter"
        )).thenReturn(Optional.of(renter));
        when(reviewRepository.findByIdAndUserId(5L, 2L))
                .thenReturn(Optional.of(review));

        reviewService.deleteReview(5L, "renter");

        verify(reviewRepository).delete(review);
    }

    @Test
    void deleteReviewShouldNotDeleteAnotherUsersReview() {
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "renter", "renter"
        )).thenReturn(Optional.of(renter));
        when(reviewRepository.findByIdAndUserId(5L, 2L))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() ->
                reviewService.deleteReview(5L, "renter")
        )
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.NOT_FOUND));

        verify(reviewRepository, never()).delete(any());
    }

    private void assertBadRequest(Runnable action) {
        assertThatThrownBy(action::run)
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.BAD_REQUEST));
    }
}
