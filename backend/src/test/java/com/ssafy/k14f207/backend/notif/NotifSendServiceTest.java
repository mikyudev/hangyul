package com.ssafy.k14f207.backend.notif;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.management.entity.ResidentGuardian;
import com.ssafy.k14f207.backend.management.entity.ConsentStatus;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianRepository;
import com.ssafy.k14f207.backend.notif.config.SolapiProperties;
import com.ssafy.k14f207.backend.notif.dto.response.NotifSendResponse;
import com.ssafy.k14f207.backend.notif.dto.solapi.SolapiMessage;
import com.ssafy.k14f207.backend.notif.service.NotifSendService;
import com.ssafy.k14f207.backend.notif.service.NotifTemplateVariableBuilder;
import com.ssafy.k14f207.backend.records.domain.AppNotification;
import com.ssafy.k14f207.backend.records.domain.ApprovalStatus;
import com.ssafy.k14f207.backend.records.domain.RawRecord;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.domain.UploadHistory;
import com.ssafy.k14f207.backend.records.repository.AppNotificationRepository;
import com.ssafy.k14f207.backend.records.repository.AuditLogRepository;
import com.ssafy.k14f207.backend.records.repository.RawRecordRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import java.lang.reflect.Method;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.then;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;

class NotifSendServiceTest {

    @Test
    @DisplayName("detail link variable should contain host, path, and query")
    void buildGuardianDetailLink_returnsHostPathAndQuery() throws Exception {
        SolapiProperties solapiProperties = new SolapiProperties();
        solapiProperties.setDetailLinkHost("k14f207.p.ssafy.io");

        String detailLink = invokeBuildGuardianDetailLink(solapiProperties);
        assertThat(detailLink).isEqualTo("k14f207.p.ssafy.io/guardian/detail?residentId=501&detailId=1024&facilityId=77");
    }

    @Test
    @DisplayName("detail link host should be normalized when scheme and trailing slash exist")
    void buildGuardianDetailLink_normalizesConfiguredHost() throws Exception {
        SolapiProperties solapiProperties = new SolapiProperties();
        solapiProperties.setDetailLinkHost("https://k14f207.p.ssafy.io/");

        String detailLink = invokeBuildGuardianDetailLink(solapiProperties);
        assertThat(detailLink).isEqualTo("k14f207.p.ssafy.io/guardian/detail?residentId=501&detailId=1024&facilityId=77");
    }

    @Test
    @DisplayName("persistAndAudit should load notifications in batch")
    void persistAndAudit_loadsNotificationsInBatch() {
        FacilityRepository facilityRepository = mock(FacilityRepository.class);
        AppNotificationRepository appNotificationRepository = mock(AppNotificationRepository.class);
        AuditLogRepository auditLogRepository = mock(AuditLogRepository.class);
        NotifSendService service = createService(facilityRepository, appNotificationRepository, auditLogRepository);

        NotifSendService.DispatchPreparation preparation = createPreparation(List.of(11L, 12L), 1L);
        AppNotification notification1 = mock(AppNotification.class);
        AppNotification notification2 = mock(AppNotification.class);
        given(notification1.getId()).willReturn(11L);
        given(notification2.getId()).willReturn(12L);
        given(appNotificationRepository.findAllById(anyCollection())).willReturn(List.of(notification1, notification2));

        Facility facility = mock(Facility.class);
        given(facilityRepository.findById(1L)).willReturn(java.util.Optional.of(facility));
        given(auditLogRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        UserPrincipal userPrincipal = mock(UserPrincipal.class);
        given(userPrincipal.getId()).willReturn(99L);

        NotifSendResponse response = service.persistAndAudit(
                preparation,
                java.util.Set.of(),
                java.util.Map.of(),
                java.util.Map.of(),
                "group-1",
                userPrincipal
        );

        assertThat(response.getFailed()).isZero();
        then(appNotificationRepository).should(times(1)).findAllById(anyCollection());
        then(appNotificationRepository).should(never()).findById(any());
    }

    @Test
    @DisplayName("persistScheduledAndAudit should load notifications in batch")
    void persistScheduledAndAudit_loadsNotificationsInBatch() {
        FacilityRepository facilityRepository = mock(FacilityRepository.class);
        AppNotificationRepository appNotificationRepository = mock(AppNotificationRepository.class);
        AuditLogRepository auditLogRepository = mock(AuditLogRepository.class);
        NotifSendService service = createService(facilityRepository, appNotificationRepository, auditLogRepository);

        NotifSendService.DispatchPreparation preparation = createPreparation(List.of(21L, 22L), 1L);
        AppNotification notification1 = mock(AppNotification.class);
        AppNotification notification2 = mock(AppNotification.class);
        given(notification1.getId()).willReturn(21L);
        given(notification2.getId()).willReturn(22L);
        given(appNotificationRepository.findAllById(anyCollection())).willReturn(List.of(notification1, notification2));

        Facility facility = mock(Facility.class);
        given(facilityRepository.findById(1L)).willReturn(java.util.Optional.of(facility));
        given(auditLogRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        UserPrincipal userPrincipal = mock(UserPrincipal.class);
        given(userPrincipal.getId()).willReturn(99L);

        NotifSendResponse response = service.persistScheduledAndAudit(
                preparation,
                java.util.Set.of(),
                java.util.Map.of(),
                java.util.Map.of(),
                "group-2",
                OffsetDateTime.parse("2026-05-16T09:00:00+09:00"),
                userPrincipal
        );

        assertThat(response.getFailed()).isZero();
        then(appNotificationRepository).should(times(1)).findAllById(anyCollection());
        then(appNotificationRepository).should(never()).findById(any());
    }

    @Test
    @DisplayName("markAllFailedAndAudit should load notifications in batch")
    void markAllFailedAndAudit_loadsNotificationsInBatch() {
        FacilityRepository facilityRepository = mock(FacilityRepository.class);
        AppNotificationRepository appNotificationRepository = mock(AppNotificationRepository.class);
        AuditLogRepository auditLogRepository = mock(AuditLogRepository.class);
        NotifSendService service = createService(facilityRepository, appNotificationRepository, auditLogRepository);

        NotifSendService.DispatchPreparation preparation = createPreparation(List.of(31L, 32L), 1L);
        AppNotification notification1 = mock(AppNotification.class);
        AppNotification notification2 = mock(AppNotification.class);
        given(notification1.getId()).willReturn(31L);
        given(notification2.getId()).willReturn(32L);
        given(appNotificationRepository.findAllById(anyCollection())).willReturn(List.of(notification1, notification2));

        Facility facility = mock(Facility.class);
        given(facilityRepository.findById(1L)).willReturn(java.util.Optional.of(facility));
        given(auditLogRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        UserPrincipal userPrincipal = mock(UserPrincipal.class);
        given(userPrincipal.getId()).willReturn(99L);

        NotifSendResponse response = service.markAllFailedAndAudit(
                preparation,
                "forced-fail",
                userPrincipal
        );

        assertThat(response.getFailed()).isEqualTo(2);
        then(appNotificationRepository).should(times(1)).findAllById(anyCollection());
        then(appNotificationRepository).should(never()).findById(any());
    }

    @Test
    @DisplayName("markAllFailedAndAudit should skip notification lookup when plan is empty")
    void markAllFailedAndAudit_skipsLookupWhenNoPlans() {
        FacilityRepository facilityRepository = mock(FacilityRepository.class);
        AppNotificationRepository appNotificationRepository = mock(AppNotificationRepository.class);
        AuditLogRepository auditLogRepository = mock(AuditLogRepository.class);
        NotifSendService service = createService(facilityRepository, appNotificationRepository, auditLogRepository);

        NotifSendService.DispatchPreparation preparation = createPreparation(List.of(), 1L);
        given(facilityRepository.findById(1L)).willReturn(java.util.Optional.empty());
        given(auditLogRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        UserPrincipal userPrincipal = mock(UserPrincipal.class);
        given(userPrincipal.getId()).willReturn(99L);

        NotifSendResponse response = service.markAllFailedAndAudit(
                preparation,
                "forced-fail",
                userPrincipal
        );

        assertThat(response.getFailed()).isZero();
        then(appNotificationRepository).should(never()).findAllById(anyCollection());
        then(appNotificationRepository).should(never()).findById(any());
    }

    @Test
    @DisplayName("prepareDispatch should batch resident-guardian and guardian lookups")
    void prepareDispatch_batchesMappingAndGuardianLookups() {
        Repository refinedRecordRepository = mock(Repository.class);
        FacilityRepository facilityRepository = mock(FacilityRepository.class);
        GuardianRepository guardianRepository = mock(GuardianRepository.class);
        ResidentGuardianRepository residentGuardianRepository = mock(ResidentGuardianRepository.class);
        AppNotificationRepository appNotificationRepository = mock(AppNotificationRepository.class);
        RawRecordRepository rawRecordRepository = mock(RawRecordRepository.class);
        NotifTemplateVariableBuilder templateVariableBuilder = mock(NotifTemplateVariableBuilder.class);
        AuditLogRepository auditLogRepository = mock(AuditLogRepository.class);

        SolapiProperties solapiProperties = new SolapiProperties();
        solapiProperties.setTemplateCode("TPL-A");
        solapiProperties.setSenderPhone("029302266");
        solapiProperties.setPfId("pf");
        solapiProperties.setTemplateId("template");
        solapiProperties.setDetailLinkHost("k14f207.p.ssafy.io");

        NotifSendService service = new NotifSendService(
                refinedRecordRepository,
                facilityRepository,
                guardianRepository,
                residentGuardianRepository,
                appNotificationRepository,
                auditLogRepository,
                rawRecordRepository,
                templateVariableBuilder,
                solapiProperties
        );

        Resident resident1 = mock(Resident.class);
        given(resident1.getId()).willReturn(501L);
        given(resident1.getName()).willReturn("R1");
        given(resident1.getFacilityId()).willReturn(1L);

        Resident resident2 = mock(Resident.class);
        given(resident2.getId()).willReturn(502L);
        given(resident2.getName()).willReturn("R2");
        given(resident2.getFacilityId()).willReturn(1L);

        RefinedRecord record1 = mock(RefinedRecord.class);
        given(record1.getId()).willReturn(101L);
        given(record1.getResident()).willReturn(resident1);
        given(record1.getApprovalStatus()).willReturn(ApprovalStatus.APPROVED);
        given(record1.getRawRecordId()).willReturn(9001L);
        given(record1.getRecordDate()).willReturn(java.time.LocalDate.of(2026, 5, 16));

        RefinedRecord record2 = mock(RefinedRecord.class);
        given(record2.getId()).willReturn(102L);
        given(record2.getResident()).willReturn(resident2);
        given(record2.getApprovalStatus()).willReturn(ApprovalStatus.APPROVED);
        given(record2.getRawRecordId()).willReturn(9002L);
        given(record2.getRecordDate()).willReturn(java.time.LocalDate.of(2026, 5, 16));

        given(refinedRecordRepository.findByIdInAndFacilityId(List.of(101L, 102L), 1L))
                .willReturn(List.of(record1, record2));

        UploadHistory uploadHistory1 = mock(UploadHistory.class);
        UploadHistory uploadHistory2 = mock(UploadHistory.class);
        RawRecord rawRecord1 = mock(RawRecord.class);
        RawRecord rawRecord2 = mock(RawRecord.class);
        given(rawRecord1.getId()).willReturn(9001L);
        given(rawRecord2.getId()).willReturn(9002L);
        given(rawRecord1.getUploadHistory()).willReturn(uploadHistory1);
        given(rawRecord2.getUploadHistory()).willReturn(uploadHistory2);
        given(rawRecordRepository.findWithUploadHistoryByIdIn(anyCollection()))
                .willReturn(List.of(rawRecord1, rawRecord2));

        Facility facility = mock(Facility.class);
        given(facility.getId()).willReturn(1L);
        given(facility.getName()).willReturn("Facility");
        given(facilityRepository.findById(1L)).willReturn(java.util.Optional.of(facility));

        ResidentGuardian mapping1 = mock(ResidentGuardian.class);
        given(mapping1.getResidentId()).willReturn(501L);
        given(mapping1.getGuardianId()).willReturn(301L);
        ResidentGuardian mapping2 = mock(ResidentGuardian.class);
        given(mapping2.getResidentId()).willReturn(502L);
        given(mapping2.getGuardianId()).willReturn(302L);
        given(residentGuardianRepository.findByResidentIdInAndConsentStatus(anyCollection(), any()))
                .willReturn(List.of(mapping1, mapping2));

        Guardian guardian1 = mock(Guardian.class);
        given(guardian1.getId()).willReturn(301L);
        given(guardian1.getName()).willReturn("G1");
        given(guardian1.getPhone()).willReturn("010-1111-1111");
        Guardian guardian2 = mock(Guardian.class);
        given(guardian2.getId()).willReturn(302L);
        given(guardian2.getName()).willReturn("G2");
        given(guardian2.getPhone()).willReturn("010-2222-2222");
        given(guardianRepository.findAllById(anyCollection())).willReturn(List.of(guardian1, guardian2));

        given(templateVariableBuilder.buildPreviewMessage(any(), any(), any(), any())).willReturn("preview");
        given(templateVariableBuilder.buildWithDetailLink(any(), any(), any(), any(), any()))
                .willReturn(java.util.Map.of("#{상세링크}", "link"));

        AtomicLong notificationId = new AtomicLong(5000L);
        given(appNotificationRepository.save(any())).willAnswer(invocation -> {
            AppNotification saved = mock(AppNotification.class);
            given(saved.getId()).willReturn(notificationId.incrementAndGet());
            return saved;
        });

        NotifSendService.DispatchPreparation preparation = service.prepareDispatch(1L, List.of(101L, 102L));

        assertThat(preparation.plans()).hasSize(2);
        then(residentGuardianRepository).should(times(1))
                .findByResidentIdInAndConsentStatus(anyCollection(), any(ConsentStatus.class));
        then(residentGuardianRepository).should(never()).findByResidentIdAndConsentStatus(any(), any());
        then(guardianRepository).should(times(1)).findAllById(anyCollection());
    }

    private String invokeBuildGuardianDetailLink(SolapiProperties solapiProperties) throws Exception {
        NotifSendService service = new NotifSendService(
                mock(Repository.class),
                mock(FacilityRepository.class),
                mock(GuardianRepository.class),
                mock(ResidentGuardianRepository.class),
                mock(AppNotificationRepository.class),
                mock(AuditLogRepository.class),
                mock(RawRecordRepository.class),
                mock(NotifTemplateVariableBuilder.class),
                solapiProperties
        );

        RefinedRecord refinedRecord = mock(RefinedRecord.class);
        Resident resident = mock(Resident.class);
        given(resident.getId()).willReturn(501L);
        given(resident.getFacilityId()).willReturn(77L);
        given(refinedRecord.getResident()).willReturn(resident);
        given(refinedRecord.getId()).willReturn(1024L);

        Method method = NotifSendService.class.getDeclaredMethod("buildGuardianDetailLink", RefinedRecord.class);
        method.setAccessible(true);
        return (String) method.invoke(service, refinedRecord);
    }

    private NotifSendService createService(
            FacilityRepository facilityRepository,
            AppNotificationRepository appNotificationRepository,
            AuditLogRepository auditLogRepository
    ) {
        SolapiProperties solapiProperties = new SolapiProperties();
        solapiProperties.setDetailLinkHost("k14f207.p.ssafy.io");
        return new NotifSendService(
                mock(Repository.class),
                facilityRepository,
                mock(GuardianRepository.class),
                mock(ResidentGuardianRepository.class),
                appNotificationRepository,
                auditLogRepository,
                mock(RawRecordRepository.class),
                mock(NotifTemplateVariableBuilder.class),
                solapiProperties
        );
    }

    private NotifSendService.DispatchPreparation createPreparation(List<Long> notificationIds, Long facilityId) {
        List<NotifSendService.DispatchPlan> plans = notificationIds.stream()
                .map(id -> new NotifSendService.DispatchPlan(
                        id,
                        id,
                        SolapiMessage.builder().to("01012341234").from("029302266").build()
                ))
                .toList();

        Map<Long, RefinedRecord> recordsById = new LinkedHashMap<>();
        Map<Long, Integer> dispatchedPerRecord = new LinkedHashMap<>();
        Map<Long, Integer> skippedPerRecord = new LinkedHashMap<>();
        for (Long id : notificationIds) {
            RefinedRecord record = mock(RefinedRecord.class);
            Resident resident = mock(Resident.class);
            given(resident.getId()).willReturn(1000L + id);
            given(record.getResident()).willReturn(resident);
            recordsById.put(id, record);
            dispatchedPerRecord.put(id, 1);
            skippedPerRecord.put(id, 0);
        }

        return new NotifSendService.DispatchPreparation(
                plans,
                notificationIds,
                recordsById,
                facilityId,
                dispatchedPerRecord,
                skippedPerRecord
        );
    }
}
