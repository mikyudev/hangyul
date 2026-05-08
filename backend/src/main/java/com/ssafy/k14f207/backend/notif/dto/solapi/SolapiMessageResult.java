package com.ssafy.k14f207.backend.notif.dto.solapi;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class SolapiMessageResult {

    private String messageId;
    private String statusCode;
    private String statusMessage;
    private String to;
    private String reason;

    @JsonProperty("customFields")
    private Object customFields;
}
