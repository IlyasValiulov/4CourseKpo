package com.example.rental.image;

import com.example.rental.image.dto.PropertyImageResponse;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
public class ImageController {

    private final ImageStorageService imageStorageService;

    public ImageController(ImageStorageService imageStorageService) {
        this.imageStorageService = imageStorageService;
    }

    @PostMapping(
            value = "/api/properties/{propertyId}/images",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public PropertyImageResponse uploadImage(
            @PathVariable Long propertyId,
            @RequestParam("file") MultipartFile file,
            Authentication authentication
    ) {
        return imageStorageService.upload(
                propertyId,
                file,
                authentication.getName()
        );
    }

    @GetMapping("/api/properties/{propertyId}/images")
    public List<PropertyImageResponse> getPropertyImages(
            @PathVariable Long propertyId
    ) {
        return imageStorageService.getPropertyImages(propertyId);
    }

    @GetMapping("/api/images/{imageId}/file")
    public ResponseEntity<Resource> getImageFile(
            @PathVariable Long imageId
    ) {
        Resource resource = imageStorageService.loadImage(imageId);

        return ResponseEntity.ok()
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=\"" + resource.getFilename() + "\""
                )
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .body(resource);
    }

    @DeleteMapping("/api/images/{imageId}")
    public ResponseEntity<Void> deleteImage(
            @PathVariable Long imageId,
            Authentication authentication
    ) {
        imageStorageService.deleteImage(
                imageId,
                authentication.getName()
        );

        return ResponseEntity.noContent().build();
    }
}
