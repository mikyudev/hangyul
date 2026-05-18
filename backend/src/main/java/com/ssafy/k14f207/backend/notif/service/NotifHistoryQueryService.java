package com.ssafy.k14f207.backend.notif.service;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.common.KoreaTime;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.exception.ErrorCode;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.notif.dto.response.NotifItemDetailResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifResidentSummaryItemResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifResidentSummaryListResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifUploadItemListResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifUploadItemResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifUploadListResponse;
import com.ssafy.k14f207.backend.notif.dto.response.NotifUploadSummaryResponse;
import com.ssafy.k14f207.backend.records.domain.AppNotification;
import com.ssafy.k14f207.backend.records.repository.AppNotificationRepository;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class NotifHistoryQueryService {

    private final FacilityRepository facilityRepository;
    private final AppNotificationRepository appNotificationRepository;

    @Transactional(readOnly = true)
    public NotifUploadListResponse listUploads(UserPrincipal userPrincipal, LocalDate startDate, LocalDate endDate) {
        Long facilityId = resolveFacilityId(userPrincipal);
        validateDateRange(startDate, endDate);

        OffsetDateTime startAt = startDate == null ? null : startDate.atStartOfDay(KoreaTime.ZONE_ID).toOffsetDateTime();
        OffsetDateTime endExclusive = endDate == null
                ? null
                : endDate.plusDays(1).atStartOfDay(KoreaTime.ZONE_ID).toOffsetDateTime();

        List<NotifUploadSummaryResponse> uploads = findUploadSummaries(facilityId, startAt, endExclusive).stream()
                .map(NotifUploadSummaryResponse::from)
                .toList();
        return NotifUploadListResponse.from(uploads);
    }

    @Transactional(readOnly = true)
    public NotifResidentSummaryListResponse listResidentSummaries(
            UserPrincipal userPrincipal,
            LocalDate startDate,
            LocalDate endDate
    ) {
        Long facilityId = resolveFacilityId(userPrincipal);
        validateDateRange(startDate, endDate);

        List<NotifResidentSummaryItemResponse> items = appNotificationRepository
                .findResidentSummariesByFacilityIdAndTargetDateRange(facilityId, startDate, endDate)
                .stream()
                .map(NotifResidentSummaryItemResponse::from)
                .toList();
        return NotifResidentSummaryListResponse.from(items);
    }

    @Transactional(readOnly = true)
    public NotifUploadItemListResponse listUploadItems(UserPrincipal userPrincipal, Long uploadId) {
        Long facilityId = resolveFacilityId(userPrincipal);

        boolean exists = appNotificationRepository.existsByFacility_IdAndUploadHistory_Id(facilityId, uploadId);
        if (!exists) {
            throw new BusinessException(
                    ErrorCode.UPLOAD_NOT_FOUND,
                    "발송 내역 업로드를 찾을 수 없습니다. uploadId=" + uploadId
            );
        }

        List<NotifUploadItemResponse> items = appNotificationRepository
                .findUploadItemsByFacilityIdAndUploadId(facilityId, uploadId)
                .stream()
                .map(NotifUploadItemResponse::from)
                .toList();
        return NotifUploadItemListResponse.from(uploadId, items);
    }

    @Transactional(readOnly = true)
    public NotifItemDetailResponse getItemDetail(UserPrincipal userPrincipal, Long notificationId) {
        Long facilityId = resolveFacilityId(userPrincipal);
        AppNotification notification = appNotificationRepository
                .findDetailByFacilityIdAndNotificationId(facilityId, notificationId)
                .orElseThrow(() -> new BusinessException(
                        ErrorCode.NOTIFICATION_NOT_FOUND,
                        "발송 건을 찾을 수 없습니다. notificationId=" + notificationId
                ));

        return NotifItemDetailResponse.from(notification);
    }

    private void validateDateRange(LocalDate startDate, LocalDate endDate) {
        if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            throw new BusinessException(
                    ErrorCode.INVALID_REQUEST,
                    "startDate must be on or before endDate."
            );
        }
    }

    private List<com.ssafy.k14f207.backend.records.repository.NotifUploadSummaryProjection> findUploadSummaries(
            Long facilityId,
            OffsetDateTime startAt,
            OffsetDateTime endExclusive
    ) {
        if (startAt != null && endExclusive != null) {
            return appNotificationRepository.findUploadSummariesByFacilityIdAndUploadedAtRange(
                    facilityId,
                    startAt,
                    endExclusive
            );
        }
        if (startAt != null) {
            return appNotificationRepository.findUploadSummariesByFacilityIdAndUploadedAtGreaterThanEqual(
                    facilityId,
                    startAt
            );
        }
        if (endExclusive != null) {
            return appNotificationRepository.findUploadSummariesByFacilityIdAndUploadedAtLessThan(
                    facilityId,
                    endExclusive
            );
        }
        return appNotificationRepository.findUploadSummariesByFacilityId(facilityId);
    }

    private Long resolveFacilityId(UserPrincipal userPrincipal) {
        if (userPrincipal == null || userPrincipal.getId() == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        return facilityRepository.findByUserId(userPrincipal.getId())
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "시설 계정이 아닙니다."))
                .getId();
    }
}
