package com.example.rental.booking;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @Query("""
            SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END
            FROM Booking b
            WHERE b.property.id = :propertyId
              AND b.status = :status
              AND b.startDate < :endDate
              AND b.endDate > :startDate
            """)
    boolean existsOverlappingBooking(
            @Param("propertyId") Long propertyId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("status") BookingStatus status
    );

    @Query("""
            SELECT b
            FROM Booking b
            WHERE b.property.id = :propertyId
              AND b.status = com.example.rental.booking.BookingStatus.ACTIVE
              AND b.startDate < :to
              AND b.endDate > :from
            ORDER BY b.startDate
            """)
    List<Booking> findCalendarBookings(
            @Param("propertyId") Long propertyId,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to
    );

    Page<Booking> findAllByUserIdOrderByCreatedAtDesc(
            Long userId,
            Pageable pageable
    );

    Page<Booking> findAllByPropertyOwnerIdOrderByCreatedAtDesc(
            Long ownerId,
            Pageable pageable
    );

    Optional<Booking> findByIdAndUserId(Long id, Long userId);

    Optional<Booking> findByIdAndPropertyOwnerId(Long id, Long ownerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Booking b WHERE b.id = :id")
    Optional<Booking> findByIdForUpdate(@Param("id") Long id);

    @Query("""
            SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END
            FROM Booking b
            WHERE b.property.id = :propertyId
              AND b.user.id = :userId
              AND b.status = com.example.rental.booking.BookingStatus.ACTIVE
              AND b.endDate <= :currentDate
            """)
    boolean existsCompletedBookingForReview(
            @Param("propertyId") Long propertyId,
            @Param("userId") Long userId,
            @Param("currentDate") LocalDate currentDate
    );

    @Query("""
            SELECT DISTINCT b.property.id
            FROM Booking b
            WHERE b.status = com.example.rental.booking.BookingStatus.ACTIVE
              AND b.startDate < :endDate
              AND b.endDate > :startDate
            """)
    List<Long> findUnavailablePropertyIds(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );
}
