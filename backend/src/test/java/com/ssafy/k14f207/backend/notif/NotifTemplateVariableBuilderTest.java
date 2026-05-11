package com.ssafy.k14f207.backend.notif;

import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.notif.service.NotifTemplateVariableBuilder;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.service.CareRecordPreviewTemplateService;
import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;

class NotifTemplateVariableBuilderTest {

    @Test
    @DisplayName("detail link is appended to template variables")
    void buildWithDetailLink_addsDetailLink() {
        CareRecordPreviewTemplateService previewTemplateService = mock(CareRecordPreviewTemplateService.class);
        NotifTemplateVariableBuilder builder = new NotifTemplateVariableBuilder(previewTemplateService);

        RefinedRecord refinedRecord = mock(RefinedRecord.class);
        Resident resident = mock(Resident.class);
        Guardian guardian = mock(Guardian.class);
        Facility facility = mock(Facility.class);

        given(refinedRecord.getCurrentText()).willReturn("{}");
        given(resident.getName()).willReturn("홍길동");
        given(guardian.getName()).willReturn("김보호자");
        given(facility.getName()).willReturn("행복센터");

        Map<String, String> base = new LinkedHashMap<>();
        base.put("#{보호자호칭}", "김보호자");
        given(previewTemplateService.buildTemplateVariables("{}", "홍길동", "김보호자", "행복센터"))
                .willReturn(base);

        Map<String, String> result = builder.buildWithDetailLink(
                refinedRecord,
                resident,
                guardian,
                facility,
                "https://hangyul.site/guardian/detail?residentId=1&detailId=2"
        );

        assertThat(result.get("#{상세링크}")).isEqualTo("https://hangyul.site/guardian/detail?residentId=1&detailId=2");
        assertThat(result.get("#{보호자호칭}")).isEqualTo("김보호자");
    }
}
