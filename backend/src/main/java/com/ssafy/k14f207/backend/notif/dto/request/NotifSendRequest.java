package com.ssafy.k14f207.backend.notif.dto.request;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class NotifSendRequest {

    @NotEmpty(message = "발송할 정제 기록 ID 목록은 비어 있을 수 없습니다.")
    private List<@NotNull Long> refinedRecordIds;

    private NotifDeliveryMode deliveryMode = NotifDeliveryMode.IMMEDIATE;

    private String sendTime;

    public NotifDeliveryMode getDeliveryMode() {
        return deliveryMode == null ? NotifDeliveryMode.IMMEDIATE : deliveryMode;
    }
}
