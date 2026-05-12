package com.ssafy.k14f207.backend.user.service;

import com.ssafy.k14f207.backend.global.config.AppProperties;
import com.ssafy.k14f207.backend.global.exception.DuplicateResourceException;
import com.ssafy.k14f207.backend.global.exception.UnauthorizedException;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.user.dto.AdminCreateFacilityUserRequest;
import com.ssafy.k14f207.backend.user.dto.AdminCreateFacilityUserResponse;
import com.ssafy.k14f207.backend.user.entity.User;
import com.ssafy.k14f207.backend.user.repository.UserRepository;
import java.time.OffsetDateTime;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Slf4j
@RequiredArgsConstructor
public class AdminUserService {

    private final UserRepository userRepository;
    private final FacilityRepository facilityRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties appProperties;

    public void verifyAdminApiKey(String apiKey) {
        String expected = appProperties.getAdmin().getApiKey();
        if (expected == null || expected.isBlank() || !expected.equals(apiKey)) {
            throw new UnauthorizedException("관리자 API 키가 유효하지 않습니다.");
        }
    }

    @Transactional
    public AdminCreateFacilityUserResponse createFacilityUser(AdminCreateFacilityUserRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("이미 사용 중인 이메일입니다.");
        }

        String encodedPassword = passwordEncoder.encode(request.getPassword());
        User savedUser = userRepository.save(request.toEntity(encodedPassword));

        Facility savedFacility = facilityRepository.save(Facility.create(
                savedUser.getUserId(),
                request.getName(),
                null,
                request.getEmail(),
                OffsetDateTime.now(),
                null,
                null
        ));

        log.info(
                "[admin] facility user issued. userId={}, facilityId={}, email={}",
                savedUser.getUserId(),
                savedFacility.getId(),
                savedUser.getEmail()
        );

        return AdminCreateFacilityUserResponse.from(savedUser, savedFacility);
    }
}
