package com.ssafy.k14f207.backend.records.dto.response;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProgramPhotoUploadResponse {

    private Long programId;
    private int uploadedCount;
    private List<ProgramPhotoItemResponse> photos;
}
