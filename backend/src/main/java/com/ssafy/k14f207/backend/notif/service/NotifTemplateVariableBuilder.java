package com.ssafy.k14f207.backend.notif.service;

import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.entity.Guardian;
import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.service.CareRecordPreviewTemplateService;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class NotifTemplateVariableBuilder {

    private final CareRecordPreviewTemplateService previewTemplateService;

    public Map<String, String> build(
            RefinedRecord refinedRecord,
            Resident resident,
            Guardian guardian,
            Facility facility
    ) {
        return previewTemplateService.buildTemplateVariables(
                refinedRecord.getCurrentText(),
                resident.getName(),
                guardian.getName(),
                facility.getName()
        );
    }

    public String buildPreviewMessage(
            RefinedRecord refinedRecord,
            Resident resident,
            Guardian guardian,
            Facility facility
    ) {
        return previewTemplateService.buildPreviewMessage(
                refinedRecord.getCurrentText(),
                resident.getName(),
                guardian.getName(),
                facility.getName()
        );
    }
}
