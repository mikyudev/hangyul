package com.ssafy.k14f207.backend.notif;

import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.management.repository.GuardianRepository;
import com.ssafy.k14f207.backend.management.repository.ResidentGuardianRepository;
import com.ssafy.k14f207.backend.notif.config.SolapiProperties;
import com.ssafy.k14f207.backend.notif.service.NotifSendService;
import com.ssafy.k14f207.backend.notif.service.NotifTemplateVariableBuilder;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.repository.AppNotificationRepository;
import com.ssafy.k14f207.backend.records.repository.AuditLogRepository;
import com.ssafy.k14f207.backend.records.repository.RawRecordRepository;
import com.ssafy.k14f207.backend.records.repository.Repository;
import java.lang.reflect.Method;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;

class NotifSendServiceTest {

    @Test
    @DisplayName("detail link variable should contain host, path, and query")
    void buildGuardianDetailLink_returnsHostPathAndQuery() throws Exception {
        SolapiProperties solapiProperties = new SolapiProperties();
        solapiProperties.setDetailLinkHost("k14f207.p.ssafy.io");

        String detailLink = invokeBuildGuardianDetailLink(solapiProperties);
        assertThat(detailLink).isEqualTo("k14f207.p.ssafy.io/guardian/detail?residentId=501&detailId=1024");
    }

    @Test
    @DisplayName("detail link host should be normalized when scheme and trailing slash exist")
    void buildGuardianDetailLink_normalizesConfiguredHost() throws Exception {
        SolapiProperties solapiProperties = new SolapiProperties();
        solapiProperties.setDetailLinkHost("https://k14f207.p.ssafy.io/");

        String detailLink = invokeBuildGuardianDetailLink(solapiProperties);
        assertThat(detailLink).isEqualTo("k14f207.p.ssafy.io/guardian/detail?residentId=501&detailId=1024");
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
        given(refinedRecord.getResident()).willReturn(resident);
        given(refinedRecord.getId()).willReturn(1024L);

        Method method = NotifSendService.class.getDeclaredMethod("buildGuardianDetailLink", RefinedRecord.class);
        method.setAccessible(true);
        return (String) method.invoke(service, refinedRecord);
    }
}
