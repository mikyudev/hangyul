package com.ssafy.k14f207.backend.auth.security.oauth2;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import java.time.LocalDate;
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
            log.info("Guardian auto-link skipped: missing Kakao name/birth fields. userId={}", userPrincipal.getId());
            return;
        }

        List<Guardian> matches = guardianRepository.findAllByNameAndBirthDateAndUserIdIsNull(
                candidate.name(),
                candidate.birthDate()
        );
        if (matches.size() != 1) {
            log.warn(
                    "Guardian auto-link skipped: candidate count={} for userId={}, name={}, birthDate={}",
                    matches.size(),
                    userPrincipal.getId(),
                    candidate.name(),
                    candidate.birthDate()
            );
            return;
        }

        matches.get(0).linkUser(userPrincipal.getId());
        log.info(
                "Guardian auto-link success. userId={}, guardianId={}, name={}, birthDate={}",
                userPrincipal.getId(),
                matches.get(0).getId(),
                candidate.name(),
                candidate.birthDate()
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
        String birthyear = digitsOnly(nullableTrim(kakaoAccount.get("birthyear")));
        String birthday = digitsOnly(nullableTrim(kakaoAccount.get("birthday")));

        if (isBlank(name) || birthyear.length() != 4 || birthday.length() != 4) {
            return null;
        }

        try {
            int year = Integer.parseInt(birthyear);
            int month = Integer.parseInt(birthday.substring(0, 2));
            int day = Integer.parseInt(birthday.substring(2, 4));
            return new LinkCandidate(name, LocalDate.of(year, month, day));
        } catch (Exception e) {
            log.warn("Guardian auto-link skipped: invalid birthday payload. birthyear={}, birthday={}", birthyear, birthday);
            return null;
        }
    }

    private String nullableTrim(Object value) {
        if (value == null) {
            return null;
        }
        return value.toString().trim();
    }

    private String digitsOnly(String value) {
        if (value == null) {
            return "";
        }
        return value.replaceAll("\\D", "");
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private record LinkCandidate(String name, LocalDate birthDate) {
    }
}
