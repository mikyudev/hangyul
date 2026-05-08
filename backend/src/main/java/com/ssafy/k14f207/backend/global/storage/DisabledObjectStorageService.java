package com.ssafy.k14f207.backend.global.storage;

import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
@ConditionalOnProperty(prefix = "app.s3", name = "enabled", havingValue = "false", matchIfMissing = true)
public class DisabledObjectStorageService implements ObjectStorageService {

    @Override
    public String uploadProgramPhoto(Long programId, MultipartFile file) {
        throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "S3 ??μ뿉 ?곌껐?섏? ?딆븯?듬땲??");
    }

    @Override
    public void deleteProgramPhoto(String photoUrl) {
        throw new BusinessException(ErrorCode.INTERNAL_SERVER_ERROR, "S3 ??μ뿉 ?곌껐?섏? ?딆븯?듬땲??");
    }
}
