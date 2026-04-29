package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.records.domain.ApprovalStatus;
import com.ssafy.k14f207.backend.records.dto.response.ListResponse;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.repository.SummaryProjection;
import com.ssafy.k14f207.backend.records.service.Service;
import java.time.OffsetDateTime;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
class ServiceTest {

    @Mock
    private Repository draftRepository;

    @InjectMocks
    private Service draftService;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("DRAFT 상태 초안 목록을 반환한다")
    void listDrafts_success() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "facility-user",
                        "N/A",
                        List.of(new SimpleGrantedAuthority("ROLE_USER"))
                )
        );

        given(draftRepository.findDraftSummaries(ApprovalStatus.DRAFT))
                .willReturn(List.of(
                        new SummaryProjection(
                                1001L,
                                501L,
                                "홍길동",
                                "오늘은 식사를 잘 하셨고 프로그램에 적극적으로 참여하셨습니다.",
                                ApprovalStatus.DRAFT,
                                OffsetDateTime.parse("2026-04-29T09:00:00+09:00")
                        )
                ));

        ListResponse result = draftService.listDrafts();

        assertThat(result.getTotalCount()).isEqualTo(1);
        assertThat(result.getDrafts()).hasSize(1);
        assertThat(result.getDrafts().get(0).getApprovalStatus()).isEqualTo("DRAFT");
        then(draftRepository).should().findDraftSummaries(ApprovalStatus.DRAFT);
    }

    @Test
    @DisplayName("인증 정보가 없으면 예외가 발생한다")
    void listDrafts_unauthorized_whenMissingAuthentication() {
        SecurityContextHolder.clearContext();

        assertThatThrownBy(() -> draftService.listDrafts())
                .isInstanceOf(BusinessException.class);
    }

    @Test
    @DisplayName("익명 인증이면 예외가 발생한다")
    void listDrafts_unauthorized_whenAnonymousAuthentication() {
        SecurityContextHolder.getContext().setAuthentication(
                new AnonymousAuthenticationToken(
                        "anonymous-key",
                        "anonymousUser",
                        List.of(new SimpleGrantedAuthority("ROLE_ANONYMOUS"))
                )
        );

        assertThatThrownBy(() -> draftService.listDrafts())
                .isInstanceOf(BusinessException.class);
    }
}


