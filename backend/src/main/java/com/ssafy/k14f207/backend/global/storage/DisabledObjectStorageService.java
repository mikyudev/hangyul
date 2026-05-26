package com.ssafy.k14f207.backend.global.storage;

import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
@ConditionalOnProperty(prefix = "app.s3", name = "enabled", havingValue = "false")
public class DisabledObjectStorageService implements ObjectStorageService {

    @Override
    public String uploadProgramPhoto(Long programId, MultipartFile file) {
        throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "S3 storage is disabled.");
    }

    @Override
    public void deleteProgramPhoto(String storedPhotoPath) {
        throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "S3 storage is disabled.");
    }

    @Override
    public String createProgramPhotoAccessUrl(String storedPhotoPath) {
        throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "S3 storage is disabled.");
    }

    @Override
    public String createProgramPhotoThumbnailAccessUrl(String storedPhotoPath) {
        throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "S3 storage is disabled.");
    }
}
