package com.ssafy.k14f207.backend.notif.dto.solapi;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.Map;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class SolapiKakaoOptions {

    private final String pfId;
    private final String templateId;
    private final Map<String, String> variables;
    private final boolean disableSms;
}
