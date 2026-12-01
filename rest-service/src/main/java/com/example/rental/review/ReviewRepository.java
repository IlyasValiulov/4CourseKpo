package com.example.rental.review;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    Page<Review> findAllByPropertyIdOrderByCreatedAtDesc(
            Long propertyId,
            Pageable pageable
    );

    boolean existsByPropertyIdAndUserId(Long propertyId, Long userId);

    java.util.Optional<Review> findByIdAndUserId(Long id, Long userId);
}
