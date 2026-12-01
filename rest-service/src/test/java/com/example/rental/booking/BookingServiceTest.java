package com.example.rental.booking;

import com.example.rental.booking.dto.BookingRequest;
import com.example.rental.property.Property;
import com.example.rental.property.PropertyRepository;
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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private PropertyRepository propertyRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private BookingService bookingService;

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
        property.setPricePerDay(new BigDecimal("100.00"));
        property.setActive(true);
    }

    @Test
    void createBookingShouldCalculateTotalPrice() {
        LocalDate start = LocalDate.now().plusDays(5);
        LocalDate end = start.plusDays(3);

        when(propertyRepository.findActiveByIdForUpdate(10L))
                .thenReturn(Optional.of(property));
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "renter",
                "renter"
        )).thenReturn(Optional.of(renter));
        when(bookingRepository.existsOverlappingBooking(
                10L, start, end, BookingStatus.ACTIVE
        )).thenReturn(false);
        when(bookingRepository.save(any(Booking.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var response = bookingService.createBooking(
                10L,
                new BookingRequest(start, end),
                "renter"
        );

        assertThat(response.totalPrice()).isEqualByComparingTo("300.00");
        assertThat(response.startDate()).isEqualTo(start);
        assertThat(response.endDate()).isEqualTo(end);
        assertThat(response.status()).isEqualTo(BookingStatus.ACTIVE);

        verify(bookingRepository).save(argThat(booking ->
                booking.getUser().equals(renter)
                        && booking.getProperty().equals(property)
                        && booking.getTotalPrice().compareTo(
                        new BigDecimal("300.00")
                ) == 0
        ));
    }

    @Test
    void createBookingShouldRejectNullDates() {
        assertBadRequest(() -> bookingService.createBooking(
                10L,
                new BookingRequest(null, LocalDate.now().plusDays(2)),
                "renter"
        ));

        verifyNoInteractions(propertyRepository, bookingRepository);
    }

    @Test
    void createBookingShouldRejectEndDateBeforeStartDate() {
        LocalDate start = LocalDate.now().plusDays(5);

        assertBadRequest(() -> bookingService.createBooking(
                10L,
                new BookingRequest(start, start),
                "renter"
        ));

        verifyNoInteractions(propertyRepository, bookingRepository);
    }

    @Test
    void createBookingShouldRejectPastStartDate() {
        LocalDate start = LocalDate.now().minusDays(1);

        assertBadRequest(() -> bookingService.createBooking(
                10L,
                new BookingRequest(start, start.plusDays(2)),
                "renter"
        ));

        verifyNoInteractions(propertyRepository, bookingRepository);
    }

    @Test
    void createBookingShouldRejectMissingProperty() {
        LocalDate start = LocalDate.now().plusDays(2);

        when(propertyRepository.findActiveByIdForUpdate(10L))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> bookingService.createBooking(
                10L,
                new BookingRequest(start, start.plusDays(2)),
                "renter"
        ))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void createBookingShouldRejectOwnerBookingOwnProperty() {
        LocalDate start = LocalDate.now().plusDays(2);

        when(propertyRepository.findActiveByIdForUpdate(10L))
                .thenReturn(Optional.of(property));
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "owner",
                "owner"
        )).thenReturn(Optional.of(owner));

        assertBadRequest(() -> bookingService.createBooking(
                10L,
                new BookingRequest(start, start.plusDays(2)),
                "owner"
        ));

        verify(bookingRepository, never()).save(any());
    }

    @Test
    void createBookingShouldRejectOverlappingDates() {
        LocalDate start = LocalDate.now().plusDays(2);
        LocalDate end = start.plusDays(2);

        when(propertyRepository.findActiveByIdForUpdate(10L))
                .thenReturn(Optional.of(property));
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "renter",
                "renter"
        )).thenReturn(Optional.of(renter));
        when(bookingRepository.existsOverlappingBooking(
                10L, start, end, BookingStatus.ACTIVE
        )).thenReturn(true);

        assertThatThrownBy(() -> bookingService.createBooking(
                10L,
                new BookingRequest(start, end),
                "renter"
        ))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.CONFLICT));

        verify(bookingRepository, never()).save(any());
    }

    @Test
    void getBookedDatesShouldReturnDateRanges() {
        LocalDate start = LocalDate.now().plusDays(3);
        LocalDate end = start.plusDays(2);

        Booking booking = new Booking();
        booking.setStartDate(start);
        booking.setEndDate(end);

        when(propertyRepository.existsByIdAndActiveTrue(10L))
                .thenReturn(true);
        when(bookingRepository.findCalendarBookings(10L, start, end))
                .thenReturn(List.of(booking));

        var result = bookingService.getBookedDates(10L, start, end);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).startDate()).isEqualTo(start);
        assertThat(result.get(0).endDate()).isEqualTo(end);
    }

    @Test
    void getBookedDatesShouldRejectInvalidRange() {
        LocalDate date = LocalDate.now().plusDays(2);

        assertBadRequest(() ->
                bookingService.getBookedDates(10L, date, date)
        );

        verifyNoInteractions(propertyRepository, bookingRepository);
    }

    @Test
    void getBookedDatesShouldRejectMissingProperty() {
        LocalDate start = LocalDate.now().plusDays(2);

        when(propertyRepository.existsByIdAndActiveTrue(10L))
                .thenReturn(false);

        assertThatThrownBy(() ->
                bookingService.getBookedDates(10L, start, start.plusDays(2))
        )
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void getMyBookingsShouldReturnPage() {
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "renter",
                "renter"
        )).thenReturn(Optional.of(renter));

        // renter.getId() == 2L, выставлен через ReflectionTestUtils
        when(bookingRepository.findAllByUserIdOrderByCreatedAtDesc(
                2L,
                PageRequest.of(0, 10)
        )).thenReturn(Page.empty());

        Page<?> result = bookingService.getMyBookings("renter", 0, 10);

        assertThat(result).isEmpty();
    }

    @Test
    void getBookingsForMyPropertiesShouldReturnPage() {
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "owner",
                "owner"
        )).thenReturn(Optional.of(owner));

        // owner.getId() == 1L, выставлен через ReflectionTestUtils
        when(bookingRepository.findAllByPropertyOwnerIdOrderByCreatedAtDesc(
                1L,
                PageRequest.of(0, 10)
        )).thenReturn(Page.empty());

        assertThat(bookingService.getBookingsForMyProperties(
                "owner", 0, 10
        )).isEmpty();
    }

    @Test
    void getMyBookingsShouldRejectInvalidPagination() {
        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "renter",
                "renter"
        )).thenReturn(Optional.of(renter));

        assertBadRequest(() ->
                bookingService.getMyBookings("renter", -1, 10)
        );

        assertBadRequest(() ->
                bookingService.getMyBookings("renter", 0, 101)
        );
    }

    @Test
    void cancelBookingShouldChangeStatus() {
        Booking booking = new Booking();
        booking.setUser(renter);
        booking.setStatus(BookingStatus.ACTIVE);

        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "renter",
                "renter"
        )).thenReturn(Optional.of(renter));
        when(bookingRepository.findByIdForUpdate(5L))
                .thenReturn(Optional.of(booking));
        when(bookingRepository.save(booking)).thenReturn(booking);

        bookingService.cancelBooking(5L, "renter");

        assertThat(booking.getStatus()).isEqualTo(BookingStatus.CANCELLED);
        verify(bookingRepository).save(booking);
    }

    @Test
    void cancelBookingShouldRejectAnotherRenter() {
        Booking booking = new Booking();
        booking.setUser(owner); // owner.id=1L ≠ renter.id=2L → FORBIDDEN
        booking.setStatus(BookingStatus.ACTIVE);

        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "renter",
                "renter"
        )).thenReturn(Optional.of(renter));
        when(bookingRepository.findByIdForUpdate(5L))
                .thenReturn(Optional.of(booking));

        assertThatThrownBy(() ->
                bookingService.cancelBooking(5L, "renter")
        )
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.FORBIDDEN));

        verify(bookingRepository, never()).save(any());
    }

    @Test
    void cancelBookingShouldRejectAlreadyCancelledBooking() {
        Booking booking = new Booking();
        booking.setUser(renter);
        booking.setStatus(BookingStatus.CANCELLED);

        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
                "renter",
                "renter"
        )).thenReturn(Optional.of(renter));
        when(bookingRepository.findByIdForUpdate(5L))
                .thenReturn(Optional.of(booking));

        assertThatThrownBy(() ->
                bookingService.cancelBooking(5L, "renter")
        )
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.CONFLICT));

        verify(bookingRepository, never()).save(any());
    }

    private void assertBadRequest(Runnable action) {
        assertThatThrownBy(action::run)
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.BAD_REQUEST));
    }
}
