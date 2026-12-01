package com.example.rental.review;

import com.example.rental.booking.BookingRepository;
import com.example.rental.property.Property;
import com.example.rental.property.PropertyRepository;
import com.example.rental.review.dto.ReviewRequest;
import com.example.rental.review.dto.ReviewResponse;
import com.example.rental.user.User;
import com.example.rental.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;

    public ReviewService(
            ReviewRepository reviewRepository,
            PropertyRepository propertyRepository,
            UserRepository userRepository,
            BookingRepository bookingRepository
    ) {
        this.reviewRepository = reviewRepository;
        this.propertyRepository = propertyRepository;
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
    }

    @Transactional(readOnly = true)
    public Page<ReviewResponse> getPropertyReviews(
            Long propertyId,
            int page,
            int size
    ) {
        validatePagination(page, size);

        if (!propertyRepository.existsByIdAndActiveTrue(propertyId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Объявление не найдено"
            );
        }

        Pageable pageable = PageRequest.of(page, size);

        return reviewRepository
                .findAllByPropertyIdOrderByCreatedAtDesc(propertyId, pageable)
                .map(this::toResponse);
    }

    @Transactional
    public ReviewResponse createReview(
            Long propertyId,
            ReviewRequest request,
            String username
    ) {
        User user = findUser(username);

        Property property = propertyRepository
                .findByIdAndActiveTrue(propertyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Объявление не найдено"
                ));

        if (property.getOwner().getId().equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Нельзя оставить отзыв на собственное объявление"
            );
        }

        boolean hasCompletedBooking = bookingRepository
                .existsCompletedBookingForReview(
                        propertyId,
                        user.getId(),
                        java.time.LocalDate.now()
                );

        if (!hasCompletedBooking) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Оставить отзыв можно только после завершения аренды"
            );
        }

        if (reviewRepository.existsByPropertyIdAndUserId(
                propertyId,
                user.getId()
        )) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Вы уже оставили отзыв на это объявление"
            );
        }

        Review review = new Review();
        review.setProperty(property);
        review.setUser(user);
        review.setText(request.text().trim());
        review.setRating(request.rating());

        return toResponse(reviewRepository.save(review));
    }

    @Transactional
    public void deleteReview(Long reviewId, String username) {
        User user = findUser(username);

        Review review = reviewRepository
                .findByIdAndUserId(reviewId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Отзыв не найден"
                ));

        reviewRepository.delete(review);
    }

    private User findUser(String username) {
        return userRepository
                .findByUsernameIgnoreCaseOrEmailIgnoreCase(username, username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Пользователь не найден"
                ));
    }

    private void validatePagination(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Некорректные параметры пагинации"
            );
        }
    }

    private ReviewResponse toResponse(Review review) {
        return new ReviewResponse(
                review.getId(),
                review.getProperty().getId(),
                review.getUser().getId(),
                review.getUser().getUsername(),
                review.getText(),
                review.getRating(),
                review.getCreatedAt()
        );
    }
}
