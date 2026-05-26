package com.ssafy.k14f207.backend.global.storage;

import java.io.IOException;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.net.URI;
import java.time.Duration;
import java.time.LocalDate;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import javax.imageio.ImageIO;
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

    private static final int THUMBNAIL_MAX_SIDE = 1024;
    private static final long PRESIGN_CACHE_SAFETY_MARGIN_MILLIS = 60_000L;
    private static final String PROGRAM_PHOTO_PREFIX = "program-photos/";
    private static final String PROGRAM_PHOTO_THUMBNAIL_PREFIX = "program-photo-thumbnails/";

    private final S3Client s3Client;
    private final S3Presigner s3Presigner;
    private final S3StorageProperties properties;
    private final String normalizedPrefix;
    private final Map<String, CachedPresignedUrl> presignedUrlCache = new ConcurrentHashMap<>();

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
        String thumbnailObjectKey = buildThumbnailObjectKey(objectKey);
        try {
            byte[] originalBytes = file.getBytes();
            putObject(objectKey, file.getContentType(), originalBytes);
            putObject(thumbnailObjectKey, file.getContentType(), createThumbnailBytes(originalBytes, file.getOriginalFilename()));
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
        s3Client.deleteObject(DeleteObjectRequest.builder()
                .bucket(properties.getBucket())
                .key(buildThumbnailObjectKey(objectKey))
                .build());
    }

    @Override
    public String createProgramPhotoAccessUrl(String storedPhotoPath) {
        String objectKey = resolveObjectKey(storedPhotoPath);
        return createCachedAccessUrl("original:" + objectKey, objectKey);
    }

    @Override
    public String createProgramPhotoThumbnailAccessUrl(String storedPhotoPath) {
        String objectKey = buildThumbnailObjectKey(resolveObjectKey(storedPhotoPath));
        return createCachedAccessUrl("thumbnail:" + objectKey, objectKey);
    }

    private String createCachedAccessUrl(String cacheKey, String objectKey) {
        long now = System.currentTimeMillis();
        CachedPresignedUrl cached = presignedUrlCache.get(cacheKey);
        if (cached != null && cached.expiresAtMillis() > now) {
            return cached.url();
        }

        GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(properties.getBucket())
                .key(objectKey)
                .build();
        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(Duration.ofSeconds(properties.getPresignTtlSeconds()))
                .getObjectRequest(getObjectRequest)
                .build();
        String url = s3Presigner.presignGetObject(presignRequest).url().toString();
        long cacheMillis = Math.max(0L, Duration.ofSeconds(properties.getPresignTtlSeconds()).toMillis()
                - PRESIGN_CACHE_SAFETY_MARGIN_MILLIS);
        presignedUrlCache.put(cacheKey, new CachedPresignedUrl(url, now + cacheMillis));
        return url;
    }

    private void putObject(String objectKey, String contentType, byte[] bytes) {
        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(properties.getBucket())
                .key(objectKey)
                .contentType(contentType)
                .contentLength((long) bytes.length)
                .build();
        s3Client.putObject(request, RequestBody.fromBytes(bytes));
    }

    private byte[] createThumbnailBytes(byte[] originalBytes, String originalFilename) throws IOException {
        BufferedImage source = ImageIO.read(new ByteArrayInputStream(originalBytes));
        if (source == null) {
            return originalBytes;
        }

        int sourceWidth = source.getWidth();
        int sourceHeight = source.getHeight();
        int maxSide = Math.max(sourceWidth, sourceHeight);
        if (maxSide <= THUMBNAIL_MAX_SIDE) {
            return originalBytes;
        }

        double ratio = (double) THUMBNAIL_MAX_SIDE / maxSide;
        int thumbnailWidth = Math.max(1, (int) Math.round(sourceWidth * ratio));
        int thumbnailHeight = Math.max(1, (int) Math.round(sourceHeight * ratio));
        String format = resolveThumbnailFormat(originalFilename);
        int imageType = "jpg".equals(format) ? BufferedImage.TYPE_INT_RGB : BufferedImage.TYPE_INT_ARGB;
        BufferedImage thumbnail = new BufferedImage(thumbnailWidth, thumbnailHeight, imageType);
        Graphics2D graphics = thumbnail.createGraphics();
        try {
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            graphics.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            graphics.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            graphics.drawImage(source, 0, 0, thumbnailWidth, thumbnailHeight, null);
        } finally {
            graphics.dispose();
        }

        ByteArrayOutputStream output = new ByteArrayOutputStream();
        if (!ImageIO.write(thumbnail, format, output)) {
            return originalBytes;
        }
        return output.toByteArray();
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

    private String buildThumbnailObjectKey(String objectKey) {
        if (objectKey.startsWith(normalizedPrefix + PROGRAM_PHOTO_PREFIX)) {
            return normalizedPrefix
                    + PROGRAM_PHOTO_THUMBNAIL_PREFIX
                    + objectKey.substring((normalizedPrefix + PROGRAM_PHOTO_PREFIX).length());
        }
        if (objectKey.startsWith(PROGRAM_PHOTO_PREFIX)) {
            return PROGRAM_PHOTO_THUMBNAIL_PREFIX + objectKey.substring(PROGRAM_PHOTO_PREFIX.length());
        }
        return normalizedPrefix + PROGRAM_PHOTO_THUMBNAIL_PREFIX + objectKey.substring(normalizedPrefix.length());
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

    private String resolveThumbnailFormat(String filename) {
        String extension = resolveExtension(filename);
        return switch (extension) {
            case ".png" -> "png";
            case ".jpg", ".jpeg" -> "jpg";
            default -> "jpg";
        };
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

    private record CachedPresignedUrl(String url, long expiresAtMillis) {
    }
}
