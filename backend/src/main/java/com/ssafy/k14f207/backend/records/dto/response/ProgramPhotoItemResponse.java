package com.ssafy.k14f207.backend.records.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProgramPhotoItemResponse {

    private Long photoId;
    private String photoUrl;
    private String thumbnailUrl;
    private String uploadedAt;
}
