package com.example.rental.image;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PropertyImageRepository extends JpaRepository<PropertyImage, Long> {

    List<PropertyImage> findAllByPropertyIdOrderByUploadedAtAsc(Long propertyId);

    Optional<PropertyImage> findByIdAndPropertyOwnerUsernameIgnoreCase(Long id, String username);

    List<PropertyImage> findAllByPropertyId(Long propertyId);
}
