package com.ssafy.k14f207.backend.notif;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.notif.dto.response.NotifItemDetailResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifResidentSummaryListResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifUploadItemListResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifUploadListResponse;
import com.ssafy.k14f207.backend.notif.service.NotifHistoryQueryService;
import com.ssafy.k14f207.backend.records.domain.AppNotification;
import com.ssafy.k14f207.backend.records.domain.NotificationStatus;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.repository.AppNotificationRepository;
import com.ssafy.k14f207.backend.records.repository.NotifUploadItemProjection;
import com.ssafy.k14f207.backend.records.repository.NotifResidentSummaryProjection;
import com.ssafy.k14f207.backend.records.repository.NotifUploadSummaryProjection;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;

@ExtendWith(MockitoExtension.class)
class NotifHistoryQueryServiceTest {

    @Mock
    private FacilityRepository facilityRepository;

    @Mock
    private AppNotificationRepository appNotificationRepository;

    @InjectMocks
    private NotifHistoryQueryService notifHistoryQueryService;

    @BeforeEach
    void setUp() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("테스트 시설")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 77L);
        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
    }

    @Test
    @DisplayName("업로드 단위 리스트 조회")
    void listUploads_success() {
        given(appNotificationRepository.findUploadSummariesByFacilityId(77L))
                .willReturn(List.of(
                        new NotifUploadSummaryProjection(
                                801L,
                                "care-record-2026-05-05.xls",
                                "2026-05-05",
                                OffsetDateTime.parse("2026-05-05T09:00:00+09:00"),
                                3L,
                                2L,
                                1L,
                                0L,
                                OffsetDateTime.parse("2026-05-05T18:00:00+09:00")
                        )
                ));

        NotifUploadListResponse response = notifHistoryQueryService.listUploads(UserPrincipal.create(10L), null, null);

        assertThat(response.getTotalCount()).isEqualTo(1);
        assertThat(response.getUploads().get(0).getUploadId()).isEqualTo(801L);
        assertThat(response.getUploads().get(0).getSentCount()).isEqualTo(2L);
    }

    @Test
    @DisplayName("업로드별 발송 건 리스트 조회 - 업로드 없음")
    void listUploads_withDateRange_success() {
        LocalDate startDate = LocalDate.parse("2026-05-01");
        LocalDate endDate = LocalDate.parse("2026-05-31");
        OffsetDateTime expectedStartAt = startDate.atStartOfDay(ZoneId.systemDefault()).toOffsetDateTime();
        OffsetDateTime expectedEndExclusive = endDate.plusDays(1).atStartOfDay(ZoneId.systemDefault()).toOffsetDateTime();

        given(appNotificationRepository.findUploadSummariesByFacilityIdAndUploadedAtRange(77L, expectedStartAt, expectedEndExclusive))
                .willReturn(List.of());

        NotifUploadListResponse response = notifHistoryQueryService
                .listUploads(UserPrincipal.create(10L), startDate, endDate);

        assertThat(response.getTotalCount()).isEqualTo(0);
    }

    @Test
    @DisplayName("업로드 단위 리스트 조회 - 잘못된 날짜 범위")
    void listUploads_invalidDateRange() {
        assertThatThrownBy(() -> notifHistoryQueryService.listUploads(
                UserPrincipal.create(10L),
                LocalDate.parse("2026-05-31"),
                LocalDate.parse("2026-05-01")
        ))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.INVALID_REQUEST));
    }

    @Test
    @DisplayName("업로드별 발송 건 리스트 조회 - 업로드 없음")
    void listUploadItems_notFound() {
        given(appNotificationRepository.existsByFacility_IdAndUploadHistory_Id(77L, 801L)).willReturn(false);

        assertThatThrownBy(() -> notifHistoryQueryService.listUploadItems(UserPrincipal.create(10L), 801L))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.UPLOAD_NOT_FOUND));
    }

    @Test
    @DisplayName("업로드별 발송 건 리스트 조회")
    void listUploadItems_success() {
        given(appNotificationRepository.existsByFacility_IdAndUploadHistory_Id(77L, 801L)).willReturn(true);
        given(appNotificationRepository.findUploadItemsByFacilityIdAndUploadId(77L, 801L))
                .willReturn(List.of(
                        new NotifUploadItemProjection(
                                9001L,
                                101L,
                                11L,
                                "홍길동",
                                21L,
                                "김보호",
                                "TPL-B",
                                LocalDate.parse("2026-05-05"),
                                NotificationStatus.SENT,
                                OffsetDateTime.parse("2026-05-05T18:00:00+09:00"),
                                OffsetDateTime.parse("2026-05-05T17:59:00+09:00"),
                                null
                        )
                ));

        NotifUploadItemListResponse response = notifHistoryQueryService.listUploadItems(UserPrincipal.create(10L), 801L);

        assertThat(response.getUploadId()).isEqualTo(801L);
        assertThat(response.getTotalCount()).isEqualTo(1);
        assertThat(response.getItems().get(0).getNotificationId()).isEqualTo(9001L);
    }

    @Test
    @DisplayName("resident summary query succeeds")
    void listResidentSummaries_success() {
        given(appNotificationRepository.findResidentSummariesByFacilityIdAndTargetDateRange(
                77L,
                LocalDate.parse("2026-05-01"),
                LocalDate.parse("2026-05-31")
        )).willReturn(List.of(
                new NotifResidentSummaryProjection(
                        9001L,
                        801L,
                        101L,
                        11L,
                        "Kim Resident",
                        "101",
                        21L,
                        "Guardian A",
                        "TPL-A",
                        LocalDate.parse("2026-05-05"),
                        NotificationStatus.SENT,
                        OffsetDateTime.parse("2026-05-05T18:00:00+09:00"),
                        OffsetDateTime.parse("2026-05-05T17:59:00+09:00"),
                        null
                )
        ));

        NotifResidentSummaryListResponse response = notifHistoryQueryService.listResidentSummaries(
                UserPrincipal.create(10L),
                LocalDate.parse("2026-05-01"),
                LocalDate.parse("2026-05-31")
        );

        assertThat(response.getTotalCount()).isEqualTo(1);
        assertThat(response.getItems().get(0).getResidentRoom()).isEqualTo("101");
        assertThat(response.getItems().get(0).getStatus()).isEqualTo("SENT");
    }

    @Test
    @DisplayName("발송 건 상세 조회")
    void getItemDetail_success() {
        AppNotification notification = mock(AppNotification.class);
        RefinedRecord refinedRecord = mock(RefinedRecord.class);
        Resident resident = mock(Resident.class);
        Guardian guardian = mock(Guardian.class);
        UploadHistory uploadHistory = mock(UploadHistory.class);

        given(notification.getId()).willReturn(9001L);
        given(notification.getUploadHistory()).willReturn(uploadHistory);
        given(uploadHistory.getId()).willReturn(801L);
        given(uploadHistory.getFileName()).willReturn("care-record-2026-05-05.xls");
        given(notification.getRefinedRecord()).willReturn(refinedRecord);
        given(refinedRecord.getId()).willReturn(101L);
        given(refinedRecord.getResident()).willReturn(resident);
        given(resident.getId()).willReturn(11L);
        given(resident.getName()).willReturn("홍길동");
        given(notification.getGuardian()).willReturn(guardian);
        given(guardian.getId()).willReturn(21L);
        given(guardian.getName()).willReturn("김보호");
        given(notification.getTemplateCode()).willReturn("TPL-B");
        given(notification.getTargetDate()).willReturn(LocalDate.parse("2026-05-05"));
        given(notification.getStatus()).willReturn(NotificationStatus.SENT);
        given(notification.getSentAt()).willReturn(OffsetDateTime.parse("2026-05-05T18:00:00+09:00"));
        given(notification.getCreatedAt()).willReturn(OffsetDateTime.parse("2026-05-05T17:59:00+09:00"));
        given(notification.getFailReason()).willReturn(null);
        given(notification.getSentTextSnapshot()).willReturn("테스트 본문");
        given(appNotificationRepository.findDetailByFacilityIdAndNotificationId(77L, 9001L))
                .willReturn(Optional.of(notification));

        NotifItemDetailResponse response = notifHistoryQueryService.getItemDetail(UserPrincipal.create(10L), 9001L);

        assertThat(response.getNotificationId()).isEqualTo(9001L);
        assertThat(response.getUploadId()).isEqualTo(801L);
        assertThat(response.getSentTextSnapshot()).isEqualTo("테스트 본문");
    }

    @Test
    @DisplayName("발송 건 상세 조회 - 없음")
    void getItemDetail_notFound() {
        given(appNotificationRepository.findDetailByFacilityIdAndNotificationId(anyLong(), anyLong()))
                .willReturn(Optional.empty());

        assertThatThrownBy(() -> notifHistoryQueryService.getItemDetail(UserPrincipal.create(10L), 9001L))
                .isInstanceOfSatisfying(BusinessException.class, exception ->
                        assertThat(exception.getErrorCode()).isEqualTo(ErrorCode.NOTIFICATION_NOT_FOUND));
    }
}
