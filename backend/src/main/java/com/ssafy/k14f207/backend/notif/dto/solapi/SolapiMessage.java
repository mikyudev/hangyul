package com.ssafy.k14f207.backend.notif.dto.solapi;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class SolapiMessage {

    private final String to;
    private final String from;
    private final SolapiKakaoOptions kakaoOptions;
}
