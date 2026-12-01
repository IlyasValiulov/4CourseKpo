package com.example.rental.property;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

public interface PropertyRepository extends JpaRepository<Property, Long> {

    Page<Property> findAllByActiveTrue(Pageable pageable);

    Page<Property> findAllByOwnerIdAndActiveTrue(Long ownerId, Pageable pageable);

    Page<Property> findAllByOwnerIdAndActiveFalse(Long ownerId, Pageable pageable);

    Optional<Property> findByIdAndActiveTrue(Long id);

    Optional<Property> findByIdAndOwnerId(Long id, Long ownerId);

    Optional<Property> findByIdAndOwnerUsernameIgnoreCase(Long propertyId, String username);

    boolean existsById(Long id);

    boolean existsByIdAndActiveTrue(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT p
            FROM Property p
            WHERE p.id = :id
              AND p.active = true
            """)
    Optional<Property> findActiveByIdForUpdate(@Param("id") Long id);

    @Query("""
            SELECT p
            FROM Property p
            WHERE p.active = true
              AND (
                    :query = ''
                    OR LOWER(p.title) LIKE LOWER(CONCAT('%', :query, '%'))
                    OR LOWER(p.description) LIKE LOWER(CONCAT('%', :query, '%'))
                    OR LOWER(p.address) LIKE LOWER(CONCAT('%', :query, '%'))
              )
              AND (:minPrice IS NULL OR p.pricePerDay >= :minPrice)
              AND (:maxPrice IS NULL OR p.pricePerDay <= :maxPrice)
              AND (
                    CAST(:startDate AS date) IS NULL
                    OR NOT EXISTS (
                        SELECT b.id
                        FROM Booking b
                        WHERE b.property.id = p.id
                          AND b.status = com.example.rental.booking.BookingStatus.ACTIVE
                          AND b.startDate < :endDate
                          AND b.endDate > :startDate
                    )
              )
            """)
    Page<Property> searchAvailable(
            @Param("query") String query,
            @Param("minPrice") BigDecimal minPrice,
            @Param("maxPrice") BigDecimal maxPrice,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            Pageable pageable
    );
}
