package com.ssafy.k14f207.backend.auth.security.oauth2;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class GuardianAutoLinkServiceTest {

    @Mock
    private GuardianRepository guardianRepository;

    @Mock
    private Guardian guardian;

    private GuardianAutoLinkService service;

    @BeforeEach
    void setUp() {
        service = new GuardianAutoLinkService(guardianRepository);
    }

    @Test
    @DisplayName("unique guardian candidate is auto-linked by kakao name/birth")
    void linkIfNeeded_linksUniqueCandidate() {
        UserPrincipal principal = new UserPrincipal(
                101L,
                "guardian@example.com",
                "",
                List.of(),
                Map.of(
                        "kakao_account", Map.of(
                                "name", "김보호자",
                                "birthyear", "1960",
                                "birthday", "0315"
                        )
                )
        );

        given(guardianRepository.findByUserId(101L)).willReturn(Optional.empty());
        given(guardianRepository.findAllByNameAndBirthDateAndUserIdIsNull("김보호자", LocalDate.of(1960, 3, 15)))
                .willReturn(List.of(guardian));

        service.linkIfNeeded(principal);

        verify(guardian).linkUser(101L);
    }

    @Test
    @DisplayName("already linked user skips auto-link")
    void linkIfNeeded_skipsWhenAlreadyLinked() {
        UserPrincipal principal = new UserPrincipal(
                101L,
                "guardian@example.com",
                "",
                List.of(),
                Map.of()
        );
        given(guardianRepository.findByUserId(101L)).willReturn(Optional.of(guardian));

        service.linkIfNeeded(principal);

        verify(guardianRepository, never()).findAllByNameAndBirthDateAndUserIdIsNull(org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.any());
        verify(guardian, never()).linkUser(org.mockito.ArgumentMatchers.anyLong());
    }
}
