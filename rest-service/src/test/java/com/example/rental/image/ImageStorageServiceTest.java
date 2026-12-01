package com.example.rental.image;

import com.example.rental.property.Property;
import com.example.rental.property.PropertyRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ImageStorageServiceTest {

    @TempDir
    Path temporaryDirectory;

    @Mock
    private PropertyImageRepository imageRepository;

    @Mock
    private PropertyRepository propertyRepository;

    private ImageStorageService imageStorageService;
    private Property property;

    @BeforeEach
    void setUp() {
        ImageStorageProperties properties = new ImageStorageProperties();
        properties.setLocation(temporaryDirectory.toString());

        imageStorageService = new ImageStorageService(
                imageRepository,
                propertyRepository,
                properties
        );

        property = new Property();
        property.setActive(true);
    }

    @Test
    void uploadShouldSaveValidJpegImage() {
        byte[] content = {
                (byte) 0xFF,
                (byte) 0xD8,
                (byte) 0xFF,
                0x00,
                0x01
        };

        MockMultipartFile file = new MockMultipartFile(
                "file",
                "photo.jpg",
                "image/jpeg",
                content
        );

        when(propertyRepository.findByIdAndOwnerUsernameIgnoreCase(
                10L, "owner"
        )).thenReturn(Optional.of(property));

        when(imageRepository.save(any(PropertyImage.class)))
                .thenAnswer(invocation -> {
                    PropertyImage image = invocation.getArgument(0);
                    return image;
                });

        var response = imageStorageService.upload(10L, file, "owner");

        assertThat(response.fileName()).isEqualTo("photo.jpg");
        assertThat(response.propertyId()).isNull();
        assertThat(response.url()).startsWith("/api/images/");
        assertThat(temporaryDirectory)
                .isDirectoryContaining(path -> path.toString().endsWith(".jpg"));

        verify(imageRepository).save(any(PropertyImage.class));
    }

    @Test
    void uploadShouldRejectMissingProperty() {
        MockMultipartFile file = validJpeg();

        when(propertyRepository.findByIdAndOwnerUsernameIgnoreCase(
                10L, "owner"
        )).thenReturn(Optional.empty());

        assertNotFound(() ->
                imageStorageService.upload(10L, file, "owner")
        );

        verify(imageRepository, never()).save(any());
    }

    @Test
    void uploadShouldRejectArchivedProperty() {
        property.setActive(false);

        MockMultipartFile file = validJpeg();

        when(propertyRepository.findByIdAndOwnerUsernameIgnoreCase(
                10L, "owner"
        )).thenReturn(Optional.of(property));

        assertNotFound(() ->
                imageStorageService.upload(10L, file, "owner")
        );

        verify(imageRepository, never()).save(any());
    }

    @Test
    void uploadShouldRejectEmptyFile() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "empty.jpg",
                "image/jpeg",
                new byte[0]
        );

        when(propertyRepository.findByIdAndOwnerUsernameIgnoreCase(
                10L, "owner"
        )).thenReturn(Optional.of(property));

        assertBadRequest(() ->
                imageStorageService.upload(10L, file, "owner")
        );

        verify(imageRepository, never()).save(any());
    }

    @Test
    void uploadShouldRejectUnsupportedContentType() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "document.txt",
                "text/plain",
                "not an image".getBytes()
        );

        when(propertyRepository.findByIdAndOwnerUsernameIgnoreCase(
                10L, "owner"
        )).thenReturn(Optional.of(property));

        assertBadRequest(() ->
                imageStorageService.upload(10L, file, "owner")
        );

        verify(imageRepository, never()).save(any());
    }

    @Test
    void uploadShouldRejectInvalidJpegSignature() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "fake.jpg",
                "image/jpeg",
                "not-a-jpeg-file".getBytes()
        );

        when(propertyRepository.findByIdAndOwnerUsernameIgnoreCase(
                10L, "owner"
        )).thenReturn(Optional.of(property));

        assertBadRequest(() ->
                imageStorageService.upload(10L, file, "owner")
        );

        verify(imageRepository, never()).save(any());
    }

    @Test
    void uploadShouldRejectInvalidPngSignature() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "fake.png",
                "image/png",
                "not-a-png-file".getBytes()
        );

        when(propertyRepository.findByIdAndOwnerUsernameIgnoreCase(
                10L, "owner"
        )).thenReturn(Optional.of(property));

        assertBadRequest(() ->
                imageStorageService.upload(10L, file, "owner")
        );

        verify(imageRepository, never()).save(any());
    }

    @Test
    void uploadShouldRejectInvalidWebpSignature() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "fake.webp",
                "image/webp",
                "not-a-webp-file".getBytes()
        );

        when(propertyRepository.findByIdAndOwnerUsernameIgnoreCase(
                10L, "owner"
        )).thenReturn(Optional.of(property));

        assertBadRequest(() ->
                imageStorageService.upload(10L, file, "owner")
        );

        verify(imageRepository, never()).save(any());
    }

    @Test
    void getPropertyImagesShouldReturnImages() {
        when(propertyRepository.existsById(10L)).thenReturn(true);
        when(imageRepository.findAllByPropertyIdOrderByUploadedAtAsc(10L))
                .thenReturn(List.of());

        var result = imageStorageService.getPropertyImages(10L);

        assertThat(result).isEmpty();
    }

    @Test
    void getPropertyImagesShouldRejectMissingProperty() {
        when(propertyRepository.existsById(10L)).thenReturn(false);

        assertNotFound(() ->
                imageStorageService.getPropertyImages(10L)
        );

        verifyNoInteractions(imageRepository);
    }

    @Test
    void loadImageShouldReturnExistingFile() throws IOException {
        Path imagePath = temporaryDirectory.resolve("existing.jpg");
        Files.write(imagePath, new byte[] {1, 2, 3});

        PropertyImage image = new PropertyImage();
        image.setFilePath("existing.jpg");

        when(imageRepository.findById(1L))
                .thenReturn(Optional.of(image));

        Resource resource = imageStorageService.loadImage(1L);

        assertThat(resource.exists()).isTrue();
        assertThat(resource.isReadable()).isTrue();
    }

    @Test
    void loadImageShouldRejectMissingImageRecord() {
        when(imageRepository.findById(1L))
                .thenReturn(Optional.empty());

        assertNotFound(() ->
                imageStorageService.loadImage(1L)
        );
    }

    @Test
    void loadImageShouldRejectMissingFile() {
        PropertyImage image = new PropertyImage();
        image.setFilePath("missing.jpg");

        when(imageRepository.findById(1L))
                .thenReturn(Optional.of(image));

        assertNotFound(() ->
                imageStorageService.loadImage(1L)
        );
    }

    @Test
    void loadImageShouldRejectPathTraversal() {
        PropertyImage image = new PropertyImage();
        image.setFilePath("../outside.jpg");

        when(imageRepository.findById(1L))
                .thenReturn(Optional.of(image));

        assertNotFound(() ->
                imageStorageService.loadImage(1L)
        );
    }

    @Test
    void deleteImageShouldDeleteRecordAndFile() throws IOException {
        Path imagePath = temporaryDirectory.resolve("delete.jpg");
        Files.write(imagePath, new byte[] {1, 2, 3});

        PropertyImage image = new PropertyImage();
        image.setFilePath("delete.jpg");

        when(imageRepository.findByIdAndPropertyOwnerUsernameIgnoreCase(
                1L, "owner"
        )).thenReturn(Optional.of(image));

        imageStorageService.deleteImage(1L, "owner");

        verify(imageRepository).delete(image);
        assertThat(imagePath).doesNotExist();
    }

    @Test
    void deleteImageShouldRejectAnotherOwner() {
        when(imageRepository.findByIdAndPropertyOwnerUsernameIgnoreCase(
                1L, "owner"
        )).thenReturn(Optional.empty());

        assertNotFound(() ->
                imageStorageService.deleteImage(1L, "owner")
        );

        verify(imageRepository, never()).delete(any());
    }

    @Test
    void deleteImagesByPropertyIdShouldDeleteFilesAndRecords()
            throws IOException {
        Path firstFile = temporaryDirectory.resolve("first.jpg");
        Path secondFile = temporaryDirectory.resolve("second.jpg");

        Files.write(firstFile, new byte[] {1});
        Files.write(secondFile, new byte[] {2});

        PropertyImage first = new PropertyImage();
        first.setFilePath("first.jpg");

        PropertyImage second = new PropertyImage();
        second.setFilePath("second.jpg");

        when(imageRepository.findAllByPropertyId(10L))
                .thenReturn(List.of(first, second));

        imageStorageService.deleteImagesByPropertyId(10L);

        assertThat(firstFile).doesNotExist();
        assertThat(secondFile).doesNotExist();

        verify(imageRepository).deleteAll(List.of(first, second));
    }

    private MockMultipartFile validJpeg() {
        return new MockMultipartFile(
                "file",
                "photo.jpg",
                "image/jpeg",
                new byte[] {
                        (byte) 0xFF,
                        (byte) 0xD8,
                        (byte) 0xFF,
                        0x00
                }
        );
    }

    private void assertBadRequest(Runnable action) {
        assertThatThrownBy(action::run)
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    private void assertNotFound(Runnable action) {
        assertThatThrownBy(action::run)
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(exception -> assertThat(
                        ((ResponseStatusException) exception).getStatusCode()
                ).isEqualTo(HttpStatus.NOT_FOUND));
    }
}
