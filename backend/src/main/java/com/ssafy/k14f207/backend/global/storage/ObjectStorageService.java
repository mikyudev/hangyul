package com.ssafy.k14f207.backend.global.storage;

import org.springframework.web.multipart.MultipartFile;

public interface ObjectStorageService {

    String uploadProgramPhoto(Long programId, MultipartFile file);

    void deleteProgramPhoto(String storedPhotoPath);

    String createProgramPhotoAccessUrl(String storedPhotoPath);

    String createProgramPhotoThumbnailAccessUrl(String storedPhotoPath);
}
