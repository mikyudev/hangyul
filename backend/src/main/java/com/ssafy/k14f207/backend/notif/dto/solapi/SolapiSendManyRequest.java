package com.ssafy.k14f207.backend.notif.dto.solapi;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class SolapiSendManyRequest {

    private final List<SolapiMessage> messages;
    private final boolean strict;
    private final String scheduledDate;
}
