package com.ssafy.k14f207.backend.auth.security.oauth2;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.common.PhoneNumbers;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class GuardianAutoLinkService {

    private final GuardianRepository guardianRepository;

    @Transactional
    public void linkIfNeeded(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            return;
        }
        if (guardianRepository.findByUserId(userPrincipal.getId()).isPresent()) {
            return;
        }

        LinkCandidate candidate = extractCandidate(userPrincipal.getAttributes());
        if (candidate == null) {
            log.info("Guardian auto-link skipped: missing Kakao name/phone fields. userId={}", userPrincipal.getId());
            return;
        }

        List<Guardian> matches = guardianRepository.findAllByNameAndPhoneAndUserIdIsNull(
                candidate.name(),
                candidate.phone()
        );
        if (matches.size() != 1) {
            log.warn(
                    "Guardian auto-link skipped: candidate count={} for userId={}, name={}",
                    matches.size(),
                    userPrincipal.getId(),
                    candidate.name()
            );
            return;
        }

        matches.get(0).linkUser(userPrincipal.getId());
        log.info(
                "Guardian auto-link success. userId={}, guardianId={}, name={}",
                userPrincipal.getId(),
                matches.get(0).getId(),
                candidate.name()
        );
    }

    private LinkCandidate extractCandidate(Map<String, Object> attributes) {
        if (attributes == null || attributes.isEmpty()) {
            return null;
        }

        Object kakaoAccountObj = attributes.get("kakao_account");
        if (!(kakaoAccountObj instanceof Map<?, ?> kakaoAccount)) {
            return null;
        }

        String name = nullableTrim(kakaoAccount.get("name"));
        String phone = PhoneNumbers.normalizeKorean(nullableTrim(kakaoAccount.get("phone_number")));

        if (isBlank(name) || isBlank(phone)) {
            return null;
        }
        return new LinkCandidate(name, phone);
    }

    private String nullableTrim(Object value) {
        if (value == null) {
            return null;
        }
        return value.toString().trim();
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private record LinkCandidate(String name, String phone) {
    }
}
