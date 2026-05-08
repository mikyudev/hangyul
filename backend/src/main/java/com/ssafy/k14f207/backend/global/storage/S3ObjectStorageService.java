package com.ssafy.k14f207.backend.global.storage;

import java.io.IOException;
import java.net.URI;
import java.util.Locale;
import java.util.UUID;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

@Service
@ConditionalOnProperty(prefix = "app.s3", name = "enabled", havingValue = "true")
public class S3ObjectStorageService implements ObjectStorageService {

    private final S3Client s3Client;
    private final S3StorageProperties properties;
    private final String normalizedEndpoint;

    public S3ObjectStorageService(
            S3Client s3Client,
            S3StorageProperties properties
    ) {
        this.s3Client = s3Client;
        this.properties = properties;
        this.normalizedEndpoint = normalizeEndpoint(properties.getEndpoint());
    }

    @Override
    public String uploadProgramPhoto(Long programId, MultipartFile file) {
        String objectKey = buildObjectKey(programId, file.getOriginalFilename());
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
        return normalizedEndpoint + "/" + properties.getBucket() + "/" + objectKey;
    }

    @Override
    public void deleteProgramPhoto(String photoUrl) {
        String objectKey = extractObjectKey(photoUrl);
        s3Client.deleteObject(DeleteObjectRequest.builder()
                .bucket(properties.getBucket())
                .key(objectKey)
                .build());
    }

    private String buildObjectKey(Long programId, String originalFilename) {
        String extension = resolveExtension(originalFilename);
        return "programs/" + programId + "/" + UUID.randomUUID() + extension;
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

    private String normalizeEndpoint(String endpoint) {
        if (endpoint == null || endpoint.isBlank()) {
            return URI.create("https://s3." + properties.getRegion() + ".amazonaws.com").toString();
        }
        if (endpoint.endsWith("/")) {
            return endpoint.substring(0, endpoint.length() - 1);
        }
        return endpoint;
    }

    private String extractObjectKey(String photoUrl) {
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
        throw new IllegalArgumentException("Invalid photo URL for configured bucket: " + photoUrl);
    }
}
