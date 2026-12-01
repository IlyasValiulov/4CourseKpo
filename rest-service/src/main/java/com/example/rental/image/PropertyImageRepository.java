package com.example.rental.image;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PropertyImageRepository extends JpaRepository<PropertyImage, Long> {

  List<PropertyImage> findAllByPropertyIdOrderByUploadedAtAsc(Long propertyId);

  Optional<PropertyImage> findByIdAndPropertyOwnerUsernameIgnoreCase(Long id, String username);

  List<PropertyImage> findAllByPropertyId(Long propertyId);
}
