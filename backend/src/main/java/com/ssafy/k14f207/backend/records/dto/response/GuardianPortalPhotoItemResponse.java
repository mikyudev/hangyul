package com.ssafy.k14f207.backend.records.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class GuardianPortalPhotoItemResponse {

    private Long photoId;
    private Long programId;
    private String targetDate;
    private String photoUrl;
    private String thumbnailUrl;
    private String uploadedAt;
}

