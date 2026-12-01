
package com.example.rental.property;

import com.example.rental.exception.BadRequestException;
import com.example.rental.exception.ResourceNotFoundException;
import com.example.rental.property.dto.PropertyFilterRequest;
import com.example.rental.property.dto.PropertyPageResponse;
import com.example.rental.property.dto.PropertyRequest;
import com.example.rental.property.dto.PropertyResponse;
import com.example.rental.user.User;
import com.example.rental.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
public class PropertyService {

    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public PropertyPageResponse search(PropertyFilterRequest filter) {
        validateFilter(filter);

        int page = filter.page() == null ? 0 : filter.page();
        int size = filter.size() == null ? 20 : filter.size();

        if (size > 100) {
            throw new BadRequestException(
                    "Размер страницы не может превышать 100"
            );
        }

        String query = filter.query() == null
                ? ""
                : filter.query().trim();

        Pageable pageable = PageRequest.of(
                page,
                size,
                getSort(filter.sort())
        );

        Page<Property> result = propertyRepository.searchAvailable(
                query,
                filter.minPrice(),
                filter.maxPrice(),
                filter.startDate(),
                filter.endDate(),
                pageable
        );

        return PropertyPageResponse.from(
                result.map(PropertyResponse::from)
        );
    }

    @Transactional
    public PropertyResponse create(
            String username,
            PropertyRequest request
    ) {
        User owner = findUser(username);

        Property property = new Property();
        property.setOwner(owner);
        applyRequest(property, request);
        property.setActive(true);

        return PropertyResponse.from(propertyRepository.save(property));
    }

    @Transactional(readOnly = true)
    public PropertyResponse getById(Long id) {
        Property property = propertyRepository.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Объявление не найдено"
                ));

        return PropertyResponse.from(property);
    }

    @Transactional(readOnly = true)
    public Page<PropertyResponse> getMyProperties(
            String username,
            Pageable pageable
    ) {
        User user = findUser(username);

        return propertyRepository
                .findAllByOwnerIdAndActiveTrue(user.getId(), pageable)
                .map(PropertyResponse::from);
    }

    @Transactional(readOnly = true)
    public Page<PropertyResponse> getMyArchivedProperties(
            String username,
            Pageable pageable
    ) {
        User user = findUser(username);

        return propertyRepository
                .findAllByOwnerIdAndActiveFalse(user.getId(), pageable)
                .map(PropertyResponse::from);
    }

    @Transactional
    public PropertyResponse update(
            String username,
            Long propertyId,
            PropertyRequest request
    ) {
        User owner = findUser(username);

        Property property = propertyRepository
                .findByIdAndOwnerId(propertyId, owner.getId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Объявление не найдено"
                ));

        if (!property.isActive()) {
            throw new BadRequestException(
                    "Нельзя редактировать архивное объявление"
            );
        }

        applyRequest(property, request);

        return PropertyResponse.from(propertyRepository.save(property));
    }

    @Transactional
    public void archive(String username, Long propertyId) {
        User owner = findUser(username);

        Property property = propertyRepository
                .findByIdAndOwnerId(propertyId, owner.getId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Объявление не найдено"
                ));

        property.setActive(false);
        propertyRepository.save(property);
    }

    private void validateFilter(PropertyFilterRequest filter) {
        if (filter.minPrice() != null
                && filter.maxPrice() != null
                && filter.minPrice().compareTo(filter.maxPrice()) > 0) {
            throw new BadRequestException(
                    "Минимальная цена не может превышать максимальную"
            );
        }

        if ((filter.startDate() == null) != (filter.endDate() == null)) {
            throw new BadRequestException(
                    "Для поиска по датам необходимо указать заезд и выезд"
            );
        }

        if (filter.startDate() != null) {
            if (!filter.endDate().isAfter(filter.startDate())) {
                throw new BadRequestException(
                        "Дата выезда должна быть позже даты заезда"
                );
            }

            if (filter.startDate().isBefore(LocalDate.now())) {
                throw new BadRequestException(
                        "Дата заезда не может быть в прошлом"
                );
            }
        }
    }

    private Sort getSort(PropertySort propertySort) {
        PropertySort sort = propertySort == null
                ? PropertySort.NEWEST
                : propertySort;

        return switch (sort) {
            case PRICE_ASC -> Sort.by(Sort.Direction.ASC, "pricePerDay");
            case PRICE_DESC -> Sort.by(Sort.Direction.DESC, "pricePerDay");
            case NEWEST -> Sort.by(Sort.Direction.DESC, "createdAt");
        };
    }

    private void applyRequest(Property property, PropertyRequest request) {
        property.setTitle(request.title().trim());
        property.setDescription(request.description().trim());
        property.setAddress(request.address().trim());
        property.setPricePerDay(request.pricePerDay());
        property.setCharacteristics(request.characteristics());
    }

    private User findUser(String username) {
        return userRepository.findByUsernameIgnoreCase(username)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Пользователь не найден"
                ));
    }
}
