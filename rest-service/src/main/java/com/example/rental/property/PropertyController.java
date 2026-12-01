
package com.example.rental.property;

import com.example.rental.property.dto.PropertyFilterRequest;
import com.example.rental.property.dto.PropertyRequest;
import com.example.rental.property.dto.PropertyResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/properties")
@RequiredArgsConstructor
public class PropertyController {

    private final PropertyService propertyService;

    @GetMapping
    public ResponseEntity<?> search(
            @Valid @ModelAttribute PropertyFilterRequest filter
    ) {
        return ResponseEntity.ok(propertyService.search(filter));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PropertyResponse> getById(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(propertyService.getById(id));
    }

    @PostMapping
    public ResponseEntity<PropertyResponse> create(
            Authentication authentication,
            @Valid @RequestBody PropertyRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(propertyService.create(
                        authentication.getName(),
                        request
                ));
    }

    @GetMapping("/my")
    public ResponseEntity<?> getMyProperties(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        validatePagination(page, size);

        return ResponseEntity.ok(
                propertyService.getMyProperties(
                        authentication.getName(),
                        PageRequest.of(
                                page,
                                size,
                                Sort.by(Sort.Direction.DESC, "createdAt")
                        )
                )
        );
    }

    @GetMapping("/my/archived")
    public ResponseEntity<?> getMyArchivedProperties(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        validatePagination(page, size);

        return ResponseEntity.ok(
                propertyService.getMyArchivedProperties(
                        authentication.getName(),
                        PageRequest.of(
                                page,
                                size,
                                Sort.by(Sort.Direction.DESC, "createdAt")
                        )
                )
        );
    }

    @PutMapping("/{id}")
    public ResponseEntity<PropertyResponse> update(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody PropertyRequest request
    ) {
        return ResponseEntity.ok(
                propertyService.update(
                        authentication.getName(),
                        id,
                        request
                )
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> archive(
            Authentication authentication,
            @PathVariable Long id
    ) {
        propertyService.archive(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }

    private void validatePagination(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "Некорректные параметры пагинации"
            );
        }
    }
}
