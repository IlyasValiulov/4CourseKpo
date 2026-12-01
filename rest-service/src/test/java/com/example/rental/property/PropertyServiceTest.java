package com.example.rental.property;

import com.example.rental.exception.BadRequestException;
import com.example.rental.exception.ResourceNotFoundException;
import com.example.rental.property.dto.PropertyFilterRequest;
import com.example.rental.property.dto.PropertyRequest;
import com.example.rental.user.User;
import com.example.rental.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.test.util.ReflectionTestUtils;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PropertyServiceTest {

    @Mock
    private PropertyRepository propertyRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private PropertyService propertyService;

    private User owner;
    private Property property;

    @BeforeEach
    void setUp() {
        owner = new User();
        owner.setUsername("owner");
        ReflectionTestUtils.setField(owner, "id", 1L);

        property = new Property();
        property.setOwner(owner);
        property.setTitle("Apartment");
        property.setDescription("Description");
        property.setAddress("Main street");
        property.setPricePerDay(new BigDecimal("100.00"));
        property.setActive(true);
    }

    @Test
    void createShouldSavePropertyWithTrimmedFields() {
        PropertyRequest request = new PropertyRequest(
                " Apartment ",
                " Description ",
                " Main street ",
                new BigDecimal("100.00"),
                Map.of("rooms", "2")
        );

        when(userRepository.findByUsernameIgnoreCase("owner"))
                .thenReturn(Optional.of(owner));
        when(propertyRepository.save(any(Property.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var response = propertyService.create("owner", request);

        assertThat(response.title()).isEqualTo("Apartment");
        assertThat(response.description()).isEqualTo("Description");
        assertThat(response.address()).isEqualTo("Main street");
        assertThat(response.pricePerDay()).isEqualByComparingTo("100.00");
        assertThat(response.characteristics()).containsEntry("rooms", "2");
    }

    @Test
    void createShouldFailWhenOwnerDoesNotExist() {
        when(userRepository.findByUsernameIgnoreCase("missing"))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> propertyService.create(
                "missing",
                new PropertyRequest(
                        "Title", "Description", "Address",
                        BigDecimal.TEN, Map.of()
                )
        )).isInstanceOf(ResourceNotFoundException.class);

        verify(propertyRepository, never()).save(any());
    }

    @Test
    void getByIdShouldReturnActiveProperty() {
        when(propertyRepository.findByIdAndActiveTrue(10L))
                .thenReturn(Optional.of(property));

        var response = propertyService.getById(10L);

        assertThat(response.title()).isEqualTo("Apartment");
        assertThat(response.ownerUsername()).isEqualTo("owner");
    }

    @Test
    void getByIdShouldFailWhenPropertyDoesNotExist() {
        when(propertyRepository.findByIdAndActiveTrue(10L))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> propertyService.getById(10L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void searchShouldReturnPageOfProperties() {
        when(propertyRepository.searchAvailable(
                eq("apartment"),
                isNull(),
                isNull(),
                isNull(),
                isNull(),
                any()
        )).thenReturn(new PageImpl<>(java.util.List.of(property)));

        var response = propertyService.search(new PropertyFilterRequest(
                " apartment ",
                null,
                null,
                null,
                null,
                PropertySort.NEWEST,
                0,
                20
        ));

        assertThat(response.content()).hasSize(1);
        assertThat(response.content().get(0).title()).isEqualTo("Apartment");
        assertThat(response.page()).isZero();
    }

    @Test
    void searchShouldRejectMinPriceGreaterThanMaxPrice() {
        assertThatThrownBy(() -> propertyService.search(
                new PropertyFilterRequest(
                        null,
                        new BigDecimal("200"),
                        new BigDecimal("100"),
                        null,
                        null,
                        null,
                        0,
                        20
                )
        )).isInstanceOf(BadRequestException.class);

        verifyNoInteractions(propertyRepository);
    }

    @Test
    void searchShouldRejectIncompleteDateRange() {
        assertThatThrownBy(() -> propertyService.search(
                new PropertyFilterRequest(
                        null, null, null,
                        LocalDate.now().plusDays(2),
                        null,
                        null, 0, 20
                )
        )).isInstanceOf(BadRequestException.class);
    }

    @Test
    void searchShouldRejectEndDateBeforeStartDate() {
        LocalDate start = LocalDate.now().plusDays(5);

        assertThatThrownBy(() -> propertyService.search(
                new PropertyFilterRequest(
                        null, null, null,
                        start,
                        start.minusDays(1),
                        null, 0, 20
                )
        )).isInstanceOf(BadRequestException.class);
    }

    @Test
    void searchShouldRejectPastStartDate() {
        LocalDate start = LocalDate.now().minusDays(1);

        assertThatThrownBy(() -> propertyService.search(
                new PropertyFilterRequest(
                        null, null, null,
                        start,
                        start.plusDays(2),
                        null, 0, 20
                )
        )).isInstanceOf(BadRequestException.class);
    }

    @Test
    void searchShouldRejectPageSizeAboveLimit() {
        assertThatThrownBy(() -> propertyService.search(
                new PropertyFilterRequest(
                        null, null, null, null, null,
                        null, 0, 101
                )
        )).isInstanceOf(BadRequestException.class);
    }

    @Test
    void getMyPropertiesShouldReturnOwnerProperties() {
        when(userRepository.findByUsernameIgnoreCase("owner"))
                .thenReturn(Optional.of(owner));
        when(propertyRepository.findAllByOwnerIdAndActiveTrue(
                eq(1L), any()
        )).thenReturn(Page.empty());

        Page<?> result = propertyService.getMyProperties(
                "owner",
                PageRequest.of(0, 10)
        );

        assertThat(result).isEmpty();
    }

    @Test
    void getMyArchivedPropertiesShouldReturnArchivedProperties() {
        when(userRepository.findByUsernameIgnoreCase("owner"))
                .thenReturn(Optional.of(owner));
        when(propertyRepository.findAllByOwnerIdAndActiveFalse(
                eq(1L), any()
        )).thenReturn(Page.empty());

        Page<?> result = propertyService.getMyArchivedProperties(
                "owner",
                PageRequest.of(0, 10)
        );

        assertThat(result).isEmpty();
    }

    @Test
    void updateShouldModifyOwnedProperty() {
        when(userRepository.findByUsernameIgnoreCase("owner"))
                .thenReturn(Optional.of(owner));
        when(propertyRepository.findByIdAndOwnerId(10L, 1L))
                .thenReturn(Optional.of(property));
        when(propertyRepository.save(property)).thenReturn(property);

        var response = propertyService.update(
                "owner",
                10L,
                new PropertyRequest(
                        " New title ",
                        " New description ",
                        " New address ",
                        new BigDecimal("150.00"),
                        Map.of("rooms", "3")
                )
        );

        assertThat(response.title()).isEqualTo("New title");
        assertThat(response.description()).isEqualTo("New description");
        assertThat(response.address()).isEqualTo("New address");
        assertThat(response.pricePerDay()).isEqualByComparingTo("150.00");
    }

    @Test
    void updateShouldRejectPropertyNotOwnedByUser() {
        when(userRepository.findByUsernameIgnoreCase("owner"))
                .thenReturn(Optional.of(owner));
        when(propertyRepository.findByIdAndOwnerId(10L, 1L))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> propertyService.update(
                "owner",
                10L,
                new PropertyRequest(
                        "Title", "Description", "Address",
                        BigDecimal.TEN, Map.of()
                )
        )).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void updateShouldRejectArchivedProperty() {
        property.setActive(false);

        when(userRepository.findByUsernameIgnoreCase("owner"))
                .thenReturn(Optional.of(owner));
        when(propertyRepository.findByIdAndOwnerId(10L, 1L))
                .thenReturn(Optional.of(property));

        assertThatThrownBy(() -> propertyService.update(
                "owner",
                10L,
                new PropertyRequest(
                        "Title", "Description", "Address",
                        BigDecimal.TEN, Map.of()
                )
        )).isInstanceOf(BadRequestException.class);

        verify(propertyRepository, never()).save(any());
    }

    @Test
    void archiveShouldDeactivateProperty() {
        when(userRepository.findByUsernameIgnoreCase("owner"))
                .thenReturn(Optional.of(owner));
        when(propertyRepository.findByIdAndOwnerId(10L, 1L))
                .thenReturn(Optional.of(property));
        when(propertyRepository.save(property)).thenReturn(property);

        propertyService.archive("owner", 10L);

        assertThat(property.isActive()).isFalse();
        verify(propertyRepository).save(property);
    }

    @Test
    void archiveShouldRejectPropertyNotOwnedByUser() {
        when(userRepository.findByUsernameIgnoreCase("owner"))
                .thenReturn(Optional.of(owner));
        when(propertyRepository.findByIdAndOwnerId(10L, 1L))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() ->
                propertyService.archive("owner", 10L)
        ).isInstanceOf(ResourceNotFoundException.class);
    }
}
