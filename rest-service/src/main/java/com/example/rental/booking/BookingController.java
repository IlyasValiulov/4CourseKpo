package com.example.rental.booking;

import com.example.rental.booking.dto.BookedDateRangeResponse;
import com.example.rental.booking.dto.BookingRequest;
import com.example.rental.booking.dto.BookingResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping("/api/properties/{propertyId}/bookings")
    @ResponseStatus(HttpStatus.CREATED)
    public BookingResponse createBooking(
            @PathVariable Long propertyId,
            @Valid @RequestBody BookingRequest request,
            Authentication authentication
    ) {
        return bookingService.createBooking(
                propertyId,
                request,
                authentication.getName()
        );
    }

    @GetMapping("/api/properties/{propertyId}/bookings/calendar")
    public List<BookedDateRangeResponse> getBookedDates(
            @PathVariable Long propertyId,
            @RequestParam LocalDate fromDate,
            @RequestParam LocalDate toDate
    ) {
        return bookingService.getBookedDates(
                propertyId,
                fromDate,
                toDate
        );
    }

    @GetMapping("/api/bookings/my")
    public Page<BookingResponse> getMyBookings(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return bookingService.getMyBookings(
                authentication.getName(),
                page,
                size
        );
    }

    @GetMapping("/api/bookings/received")
    public Page<BookingResponse> getBookingsForMyProperties(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return bookingService.getBookingsForMyProperties(
                authentication.getName(),
                page,
                size
        );
    }

    @PatchMapping("/api/bookings/{bookingId}/cancel")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelBooking(
            @PathVariable Long bookingId,
            Authentication authentication
    ) {
        bookingService.cancelBooking(
                bookingId,
                authentication.getName()
        );
    }
}
