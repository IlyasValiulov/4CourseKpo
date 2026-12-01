package com.example.rental.review;

import com.example.rental.review.dto.ReviewRequest;
import com.example.rental.review.dto.ReviewResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping("/api/properties/{propertyId}/reviews")
    public Page<ReviewResponse> getPropertyReviews(
            @PathVariable Long propertyId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return reviewService.getPropertyReviews(propertyId, page, size);
    }

    @PostMapping("/api/properties/{propertyId}/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewResponse createReview(
            @PathVariable Long propertyId,
            @Valid @RequestBody ReviewRequest request,
            Authentication authentication
    ) {
        return reviewService.createReview(
                propertyId,
                request,
                authentication.getName()
        );
    }

    @DeleteMapping("/api/reviews/{reviewId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteReview(
            @PathVariable Long reviewId,
            Authentication authentication
    ) {
        reviewService.deleteReview(reviewId, authentication.getName());
    }
}
