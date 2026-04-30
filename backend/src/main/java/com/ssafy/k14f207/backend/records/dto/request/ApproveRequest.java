package com.ssafy.k14f207.backend.records.dto.request;

import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class ApproveRequest {

    private List<Long> draftIds;
}
