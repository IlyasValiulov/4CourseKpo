package com.example.rental.booking;

import com.example.rental.booking.dto.BookedDateRangeResponse;
import com.example.rental.booking.dto.BookingRequest;
import com.example.rental.booking.dto.BookingResponse;
import com.example.rental.property.Property;
import com.example.rental.property.PropertyRepository;
import com.example.rental.user.User;
import com.example.rental.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;

    public BookingService(
            BookingRepository bookingRepository,
            PropertyRepository propertyRepository,
            UserRepository userRepository
    ) {
        this.bookingRepository = bookingRepository;
        this.propertyRepository = propertyRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public BookingResponse createBooking(
            Long propertyId,
            BookingRequest request,
            String username
    ) {
        validateDates(request.startDate(), request.endDate());

        /*
         * Блокировка строки объявления сериализует создание бронирований
         * одного жилья. Проверка пересечений и сохранение выполняются
         * внутри одной транзакции.
         */
        Property property = propertyRepository
                .findActiveByIdForUpdate(propertyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Объявление не найдено"
                ));

        User renter = findUser(username);

        if (property.getOwner().getId().equals(renter.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Нельзя забронировать собственное объявление"
            );
        }

        boolean overlapping = bookingRepository.existsOverlappingBooking(
                propertyId,
                request.startDate(),
                request.endDate(),
                BookingStatus.ACTIVE
        );

        if (overlapping) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Выбранные даты уже заняты"
            );
        }

        long numberOfDays = ChronoUnit.DAYS.between(
                request.startDate(),
                request.endDate()
        );

        BigDecimal totalPrice = property.getPricePerDay()
                .multiply(BigDecimal.valueOf(numberOfDays));

        Booking booking = new Booking();
        booking.setProperty(property);
        booking.setUser(renter);
        booking.setStartDate(request.startDate());
        booking.setEndDate(request.endDate());
        booking.setTotalPrice(totalPrice);
        booking.setStatus(BookingStatus.ACTIVE);

        return toResponse(bookingRepository.save(booking));
    }

    @Transactional(readOnly = true)
    public List<BookedDateRangeResponse> getBookedDates(
            Long propertyId,
            LocalDate fromDate,
            LocalDate toDate
    ) {
        if (fromDate == null || toDate == null || !fromDate.isBefore(toDate)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Некорректный диапазон дат"
            );
        }

        if (!propertyRepository.existsByIdAndActiveTrue(propertyId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Объявление не найдено"
            );
        }

        return bookingRepository.findCalendarBookings(
                        propertyId,
                        fromDate,
                        toDate
                )
                .stream()
                .map(booking -> new BookedDateRangeResponse(
                        booking.getStartDate(),
                        booking.getEndDate()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<BookingResponse> getMyBookings(
            String username,
            int page,
            int size
    ) {
        User user = findUser(username);
        Pageable pageable = createPageable(page, size);

        return bookingRepository
                .findAllByUserIdOrderByCreatedAtDesc(user.getId(), pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<BookingResponse> getBookingsForMyProperties(
            String username,
            int page,
            int size
    ) {
        User owner = findUser(username);
        Pageable pageable = createPageable(page, size);

        return bookingRepository
                .findAllByPropertyOwnerIdOrderByCreatedAtDesc(
                        owner.getId(),
                        pageable
                )
                .map(this::toResponse);
    }

    @Transactional
    public void cancelBooking(Long bookingId, String username) {
        User renter = findUser(username);

        Booking booking = bookingRepository
                .findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Бронирование не найдено"
                ));

        if (!booking.getUser().getId().equals(renter.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Отменить бронирование может только арендатор"
            );
        }

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Бронирование уже отменено"
            );
        }

        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);
    }

    private void validateDates(LocalDate startDate, LocalDate endDate) {
        if (startDate == null || endDate == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Необходимо указать даты заезда и выезда"
            );
        }

        if (!startDate.isBefore(endDate)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Дата выезда должна быть позже даты заезда"
            );
        }

        if (startDate.isBefore(LocalDate.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Нельзя забронировать жильё на прошедшую дату"
            );
        }
    }

    private User findUser(String username) {
        return userRepository
                .findByUsernameIgnoreCaseOrEmailIgnoreCase(username, username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Пользователь не найден"
                ));
    }

    private Pageable createPageable(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Некорректные параметры пагинации"
            );
        }

        return PageRequest.of(page, size);
    }

    private BookingResponse toResponse(Booking booking) {
        return new BookingResponse(
                booking.getId(),
                booking.getProperty().getId(),
                booking.getProperty().getTitle(),
                booking.getUser().getId(),
                booking.getUser().getUsername(),
                booking.getStartDate(),
                booking.getEndDate(),
                booking.getTotalPrice(),
                booking.getStatus(),
                booking.getCreatedAt()
        );
    }
}
