package com.example.rental.image;

import com.example.rental.image.dto.PropertyImageResponse;
import com.example.rental.property.Property;
import com.example.rental.property.PropertyRepository;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.*;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class ImageStorageService {

    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024;

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    private final PropertyImageRepository imageRepository;
    private final PropertyRepository propertyRepository;
    private final Path storageDirectory;

    public ImageStorageService(
            PropertyImageRepository imageRepository,
            PropertyRepository propertyRepository,
            ImageStorageProperties properties
    ) {
        this.imageRepository = imageRepository;
        this.propertyRepository = propertyRepository;

        this.storageDirectory = Paths.get(properties.getLocation())
                .toAbsolutePath()
                .normalize();

        try {
            Files.createDirectories(storageDirectory);
        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Не удалось создать директорию для изображений",
                    exception
            );
        }
    }

    @Transactional
    public PropertyImageResponse upload(
            Long propertyId,
            MultipartFile file,
            String username
    ) {
        Property property = propertyRepository
                .findByIdAndOwnerUsernameIgnoreCase(propertyId, username)
                .filter(Property::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Объявление не найдено"
                ));

        validateFile(file);

        String contentType = file.getContentType();
        String extension = getExtension(contentType);
        String storedFileName = UUID.randomUUID() + extension;

        Path targetPath = storageDirectory.resolve(storedFileName).normalize();

        if (!targetPath.startsWith(storageDirectory)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Некорректное имя файла"
            );
        }

        try {
            Files.copy(file.getInputStream(), targetPath);

            PropertyImage image = new PropertyImage();
            image.setProperty(property);
            image.setFileName(
                    StringUtils.cleanPath(file.getOriginalFilename())
            );
            image.setFilePath(storedFileName);

            PropertyImage savedImage = imageRepository.save(image);

            return toResponse(savedImage);

        } catch (IOException exception) {
            deleteFileQuietly(targetPath);

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Не удалось сохранить изображение"
            );
        } catch (RuntimeException exception) {
            deleteFileQuietly(targetPath);
            throw exception;
        }
    }

    @Transactional(readOnly = true)
    public List<PropertyImageResponse> getPropertyImages(Long propertyId) {
        if (!propertyRepository.existsById(propertyId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Объявление не найдено"
            );
        }

        return imageRepository
                .findAllByPropertyIdOrderByUploadedAtAsc(propertyId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public Resource loadImage(Long imageId) {
        PropertyImage image = imageRepository.findById(imageId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Изображение не найдено"
                ));

        Path path = storageDirectory.resolve(image.getFilePath()).normalize();

        if (!path.startsWith(storageDirectory)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Изображение не найдено"
            );
        }

        try {
            Resource resource = new UrlResource(path.toUri());

            if (!resource.exists() || !resource.isReadable()) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Файл изображения не найден"
                );
            }

            return resource;

        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Не удалось прочитать изображение"
            );
        }
    }

    @Transactional
    public void deleteImage(Long imageId, String username) {
        PropertyImage image = imageRepository
                .findByIdAndPropertyOwnerUsernameIgnoreCase(imageId, username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Изображение не найдено"
                ));

        Path path = storageDirectory.resolve(image.getFilePath()).normalize();

        imageRepository.delete(image);

        deleteFileQuietly(path);
    }

    @Transactional
    public void deleteImagesByPropertyId(Long propertyId) {
        List<PropertyImage> images =
                imageRepository.findAllByPropertyId(propertyId);

        for (PropertyImage image : images) {
            Path path = storageDirectory.resolve(image.getFilePath()).normalize();
            deleteFileQuietly(path);
        }

        imageRepository.deleteAll(images);
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Файл не выбран"
            );
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    "Размер изображения не должен превышать 10 МБ"
            );
        }

        if (!ALLOWED_CONTENT_TYPES.contains(file.getContentType())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Допустимые форматы изображений: JPEG, PNG, WebP"
            );
        }

        try {
            byte[] header = file.getInputStream().readNBytes(12);

            if (!isValidImageSignature(header, file.getContentType())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Содержимое файла не соответствует формату изображения"
                );
            }
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Не удалось проверить файл"
            );
        }
    }

    private boolean isValidImageSignature(byte[] bytes, String contentType) {
        if (bytes.length < 4) {
            return false;
        }

        return switch (contentType) {
            case "image/jpeg" ->
                    (bytes[0] & 0xFF) == 0xFF
                            && (bytes[1] & 0xFF) == 0xD8
                            && (bytes[2] & 0xFF) == 0xFF;

            case "image/png" ->
                    bytes.length >= 8
                            && (bytes[0] & 0xFF) == 0x89
                            && bytes[1] == 0x50
                            && bytes[2] == 0x4E
                            && bytes[3] == 0x47
                            && bytes[4] == 0x0D
                            && bytes[5] == 0x0A
                            && bytes[6] == 0x1A
                            && bytes[7] == 0x0A;

            case "image/webp" ->
                    bytes.length >= 12
                            && bytes[0] == 'R'
                            && bytes[1] == 'I'
                            && bytes[2] == 'F'
                            && bytes[3] == 'F'
                            && bytes[8] == 'W'
                            && bytes[9] == 'E'
                            && bytes[10] == 'B'
                            && bytes[11] == 'P';

            default -> false;
        };
    }

    private String getExtension(String contentType) {
        return switch (contentType) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Неподдерживаемый формат изображения"
            );
        };
    }

    private PropertyImageResponse toResponse(PropertyImage image) {
        return new PropertyImageResponse(
                image.getId(),
                image.getProperty().getId(),
                image.getFileName(),
                "/api/images/" + image.getId() + "/file",
                image.getUploadedAt()
        );
    }

    private void deleteFileQuietly(Path path) {
        try {
            Files.deleteIfExists(path);
        } catch (IOException ignored) {
            // Ошибка удаления файла не должна скрывать основную операцию.
        }
    }
}
