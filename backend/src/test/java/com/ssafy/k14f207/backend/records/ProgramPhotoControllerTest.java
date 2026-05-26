package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.records.controller.ProgramPhotoController;
import com.ssafy.k14f207.backend.records.dto.response.ProgramPhotoBulkDeleteResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramPhotoDeleteResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramPhotoItemResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramPhotoListResponse;
import com.ssafy.k14f207.backend.records.dto.response.ProgramPhotoUploadResponse;
import com.ssafy.k14f207.backend.records.service.ProgramPhotoService;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.data.jpa.mapping.JpaMetamodelMappingContext;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ProgramPhotoController.class)
@AutoConfigureMockMvc(addFilters = false)
class ProgramPhotoControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ProgramPhotoService programPhotoService;

    @MockBean
    private JpaMetamodelMappingContext jpaMetamodelMappingContext;

    @Test
    @DisplayName("프로그램 사진 업로드 성공")
    void uploadProgramPhotos_success() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "files",
                "group-photo.jpg",
                "image/jpeg",
                "photo".getBytes()
        );

        ProgramPhotoUploadResponse response = ProgramPhotoUploadResponse.builder()
                .programId(100L)
                .uploadedCount(1)
                .photos(List.of(
                        ProgramPhotoItemResponse.builder()
                                .photoId(3001L)
                                .photoUrl("http://minio:9000/program-photos/programs/100/abc.jpg")
                                .thumbnailUrl("http://minio:9000/program-photo-thumbnails/programs/100/abc.jpg")
                                .uploadedAt("2026-05-08T12:00:00+09:00")
                                .build()
                ))
                .build();

        given(programPhotoService.uploadProgramPhotos(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                nullable(Long.class),
                any(),
                any()
        )).willReturn(response);

        mockMvc.perform(multipart("/api/programs/100/photos").file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.programId").value(100))
                .andExpect(jsonPath("$.data.uploadedCount").value(1))
                .andExpect(jsonPath("$.data.photos[0].photoId").value(3001))
                .andExpect(jsonPath("$.data.photos[0].thumbnailUrl")
                        .value("http://minio:9000/program-photo-thumbnails/programs/100/abc.jpg"));
    }

    @Test
    @DisplayName("프로그램 사진 목록 조회 성공")
    void listProgramPhotos_success() throws Exception {
        ProgramPhotoListResponse response = ProgramPhotoListResponse.builder()
                .programId(100L)
                .totalCount(2)
                .photos(List.of(
                        ProgramPhotoItemResponse.builder()
                                .photoId(3002L)
                                .photoUrl("http://minio:9000/program-photos/programs/100/b.jpg")
                                .thumbnailUrl("http://minio:9000/program-photo-thumbnails/programs/100/b.jpg")
                                .uploadedAt("2026-05-08T12:01:00+09:00")
                                .build(),
                        ProgramPhotoItemResponse.builder()
                                .photoId(3001L)
                                .photoUrl("http://minio:9000/program-photos/programs/100/a.jpg")
                                .thumbnailUrl("http://minio:9000/program-photo-thumbnails/programs/100/a.jpg")
                                .uploadedAt("2026-05-08T12:00:00+09:00")
                                .build()
                ))
                .build();

        given(programPhotoService.listProgramPhotos(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                nullable(Long.class)
        )).willReturn(response);

        mockMvc.perform(get("/api/programs/100/photos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.programId").value(100))
                .andExpect(jsonPath("$.data.totalCount").value(2))
                .andExpect(jsonPath("$.data.photos[0].photoId").value(3002))
                .andExpect(jsonPath("$.data.photos[0].thumbnailUrl")
                        .value("http://minio:9000/program-photo-thumbnails/programs/100/b.jpg"));
    }

    @Test
    @DisplayName("프로그램 사진 단건 삭제 성공")
    void deleteProgramPhoto_success() throws Exception {
        ProgramPhotoDeleteResponse response = ProgramPhotoDeleteResponse.builder()
                .programId(100L)
                .photoId(3001L)
                .build();

        given(programPhotoService.deleteProgramPhoto(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                nullable(Long.class),
                nullable(Long.class)
        )).willReturn(response);

        mockMvc.perform(delete("/api/programs/100/photos/3001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.programId").value(100))
                .andExpect(jsonPath("$.data.photoId").value(3001));
    }

    @Test
    @DisplayName("프로그램 사진 전체 삭제 성공")
    void deleteAllProgramPhotos_success() throws Exception {
        ProgramPhotoBulkDeleteResponse response = ProgramPhotoBulkDeleteResponse.builder()
                .programId(100L)
                .deletedCount(3)
                .build();

        given(programPhotoService.deleteAllProgramPhotos(
                nullable(com.ssafy.k14f207.backend.auth.security.UserPrincipal.class),
                nullable(Long.class)
        )).willReturn(response);

        mockMvc.perform(delete("/api/programs/100/photos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(200))
                .andExpect(jsonPath("$.data.programId").value(100))
                .andExpect(jsonPath("$.data.deletedCount").value(3));
    }
}
