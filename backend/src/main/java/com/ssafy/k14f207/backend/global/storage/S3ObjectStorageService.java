package com.ssafy.k14f207.backend.global.storage;

import java.io.IOException;
import java.net.URI;
import java.time.Duration;
import java.time.LocalDate;
import java.util.Locale;
import java.util.UUID;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

@Service
@ConditionalOnProperty(prefix = "app.s3", name = "enabled", havingValue = "true", matchIfMissing = true)
public class S3ObjectStorageService implements ObjectStorageService {

    private final S3Client s3Client;
    private final S3Presigner s3Presigner;
    private final S3StorageProperties properties;
    private final String normalizedPrefix;

    public S3ObjectStorageService(
            S3Client s3Client,
            S3Presigner s3Presigner,
            S3StorageProperties properties
    ) {
        this.s3Client = s3Client;
        this.s3Presigner = s3Presigner;
        this.properties = properties;
        this.normalizedPrefix = normalizePrefix(properties.getPrefix());
    }

    @Override
    public String uploadProgramPhoto(Long programId, MultipartFile file) {
        String objectKey = buildObjectKey(file.getOriginalFilename());
        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(properties.getBucket())
                .key(objectKey)
                .contentType(file.getContentType())
                .contentLength(file.getSize())
                .build();
        try {
            s3Client.putObject(request, RequestBody.fromBytes(file.getBytes()));
        } catch (IOException e) {
            throw new IllegalStateException("Failed to read uploaded file bytes", e);
        }
        return objectKey;
    }

    @Override
    public void deleteProgramPhoto(String storedPhotoPath) {
        String objectKey = resolveObjectKey(storedPhotoPath);
        s3Client.deleteObject(DeleteObjectRequest.builder()
                .bucket(properties.getBucket())
                .key(objectKey)
                .build());
    }

    @Override
    public String createProgramPhotoAccessUrl(String storedPhotoPath) {
        String objectKey = resolveObjectKey(storedPhotoPath);
        GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(properties.getBucket())
                .key(objectKey)
                .build();
        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(Duration.ofSeconds(properties.getPresignTtlSeconds()))
                .getObjectRequest(getObjectRequest)
                .build();
        return s3Presigner.presignGetObject(presignRequest).url().toString();
    }

    private String buildObjectKey(String originalFilename) {
        String extension = resolveExtension(originalFilename);
        LocalDate today = LocalDate.now();
        return normalizedPrefix
                + "program-photos/"
                + today.getYear() + "/"
                + String.format("%02d", today.getMonthValue()) + "/"
                + String.format("%02d", today.getDayOfMonth()) + "/"
                + UUID.randomUUID() + extension;
    }

    private String resolveObjectKey(String storedPhotoPath) {
        if (storedPhotoPath == null || storedPhotoPath.isBlank()) {
            throw new IllegalArgumentException("Stored photo path must not be blank");
        }

        String trimmed = storedPhotoPath.trim();
        if (trimmed.contains("://")) {
            String parsed = extractObjectKeyFromUrl(trimmed);
            return ensurePrefixed(parsed);
        }
        if (trimmed.startsWith("/")) {
            trimmed = trimmed.substring(1);
        }
        return ensurePrefixed(trimmed);
    }

    private String ensurePrefixed(String key) {
        if (key.startsWith(normalizedPrefix)) {
            return key;
        }
        return normalizedPrefix + key;
    }

    private String normalizePrefix(String prefix) {
        if (prefix == null || prefix.isBlank()) {
            throw new IllegalStateException("app.s3.prefix must be configured (e.g. dev/ or prod/)");
        }
        String normalized = prefix.trim();
        while (normalized.startsWith("/")) {
            normalized = normalized.substring(1);
        }
        return normalized.endsWith("/") ? normalized : normalized + "/";
    }

    private String resolveExtension(String filename) {
        if (filename == null || filename.isBlank() || !filename.contains(".")) {
            return "";
        }
        String extension = filename.substring(filename.lastIndexOf('.')).toLowerCase(Locale.ROOT);
        if (extension.length() > 10) {
            return "";
        }
        return extension;
    }

    private String extractObjectKeyFromUrl(String photoUrl) {
        URI uri = URI.create(photoUrl);
        String path = uri.getPath() == null ? "" : uri.getPath();
        if (path.startsWith("/")) {
            path = path.substring(1);
        }

        String bucketPrefix = properties.getBucket() + "/";
        if (path.startsWith(bucketPrefix)) {
            return path.substring(bucketPrefix.length());
        }

        String host = uri.getHost();
        if (host != null && host.startsWith(properties.getBucket() + ".")) {
            return path;
        }
        return path;
    }
}
