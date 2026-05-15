package com.ssafy.k14f207.backend.notif.dto.solapi;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class SolapiSendManyResponse {

    private GroupInfo groupInfo;
    private List<SolapiMessageResult> messageList;
    private List<SolapiMessageResult> failedMessageList;

    @Getter
    @Setter
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class GroupInfo {
        private String groupId;
        private String status;
        private Count count;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Count {
        private int total;
        private int registeredSuccess;
        private int registeredFailed;
        private int sentTotal;
        private int sentSuccess;
        private int sentFailed;
    }
}
