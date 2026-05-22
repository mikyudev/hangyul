package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.auth.security.UserPrincipal;
import com.ssafy.k14f207.backend.global.exception.BusinessException;
import com.ssafy.k14f207.backend.global.storage.ObjectStorageService;
import com.ssafy.k14f207.backend.management.entity.Facility;
import com.ssafy.k14f207.backend.management.repository.FacilityRepository;
import com.ssafy.k14f207.backend.records.domain.Program;
import com.ssafy.k14f207.backend.records.domain.ProgramPhoto;
import com.ssafy.k14f207.backend.records.dto.response.ProgramPhotoUploadResponse;
import com.ssafy.k14f207.backend.records.repository.ProgramPhotoRepository;
import com.ssafy.k14f207.backend.records.repository.ProgramRepository;
import com.ssafy.k14f207.backend.records.service.ProgramPhotoService;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.multipart.MultipartFile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;

@ExtendWith(MockitoExtension.class)
class ProgramPhotoServiceTest {

    @Mock
    private FacilityRepository facilityRepository;
    @Mock
    private ProgramRepository programRepository;
    @Mock
    private ProgramPhotoRepository programPhotoRepository;
    @Mock
    private ObjectStorageService objectStorageService;
    @Mock
    private MultipartFile multipartFile;

    private ProgramPhotoService service;

    @BeforeEach
    void setUp() {
        service = new ProgramPhotoService(
                facilityRepository,
                programRepository,
                programPhotoRepository,
                objectStorageService
        );
    }

    @Test
    @DisplayName("single file upload works")
    void uploadProgramPhotos_singleFile_success() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("test-facility")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 10L);
        Program program = Program.createManual(facility, LocalDate.of(2026, 5, 8), "{\"programName\":\"test\"}");
        ReflectionTestUtils.setField(program, "id", 100L);

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(programRepository.findByIdAndFacility_Id(100L, 10L)).willReturn(Optional.of(program));
        given(multipartFile.isEmpty()).willReturn(false);
        given(multipartFile.getOriginalFilename()).willReturn("group-photo.jpg");
        given(multipartFile.getSize()).willReturn(1024L);
        given(objectStorageService.uploadProgramPhoto(100L, multipartFile))
                .willReturn("http://minio:9000/program-photos/programs/100/photo.jpg");
        given(objectStorageService.createProgramPhotoAccessUrl("http://minio:9000/program-photos/programs/100/photo.jpg"))
                .willReturn("https://cdn.example.com/programs/100/photo.jpg");
        given(objectStorageService.createProgramPhotoThumbnailAccessUrl("http://minio:9000/program-photos/programs/100/photo.jpg"))
                .willReturn("https://cdn.example.com/programs/100/photo-thumb.jpg");
        given(programPhotoRepository.save(any(ProgramPhoto.class))).willAnswer(invocation -> {
            ProgramPhoto photo = invocation.getArgument(0);
            ReflectionTestUtils.setField(photo, "id", 3001L);
            return photo;
        });

        ProgramPhotoUploadResponse response = service.uploadProgramPhotos(
                UserPrincipal.create(10L),
                100L,
                null,
                multipartFile
        );

        assertThat(response.getProgramId()).isEqualTo(100L);
        assertThat(response.getUploadedCount()).isEqualTo(1);
        assertThat(response.getPhotos()).hasSize(1);
        assertThat(response.getPhotos().getFirst().getPhotoId()).isEqualTo(3001L);
        assertThat(response.getPhotos().getFirst().getPhotoUrl())
                .isEqualTo("https://cdn.example.com/programs/100/photo.jpg");
        assertThat(response.getPhotos().getFirst().getThumbnailUrl())
                .isEqualTo("https://cdn.example.com/programs/100/photo-thumb.jpg");
    }

    @Test
    @DisplayName("empty upload files throws invalid request")
    void uploadProgramPhotos_emptyFiles_fail() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("test-facility")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 10L);
        Program program = Program.createManual(facility, LocalDate.of(2026, 5, 8), "{\"programName\":\"test\"}");
        ReflectionTestUtils.setField(program, "id", 100L);

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(programRepository.findByIdAndFacility_Id(100L, 10L)).willReturn(Optional.of(program));

        assertThatThrownBy(() -> service.uploadProgramPhotos(
                UserPrincipal.create(10L),
                100L,
                List.of(),
                null
        )).isInstanceOf(BusinessException.class);
    }

    @Test
    @DisplayName("list program photos ordered by uploadedAt desc")
    void listProgramPhotos_success() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("test-facility")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 10L);
        Program program = Program.createManual(facility, LocalDate.of(2026, 5, 8), "{\"programName\":\"test\"}");
        ReflectionTestUtils.setField(program, "id", 100L);

        ProgramPhoto newer = ProgramPhoto.create(program, "http://minio:9000/program-photos/programs/100/new.jpg");
        ReflectionTestUtils.setField(newer, "id", 5002L);
        ReflectionTestUtils.setField(newer, "uploadedAt", OffsetDateTime.parse("2026-05-08T12:00:00+09:00"));
        ProgramPhoto older = ProgramPhoto.create(program, "http://minio:9000/program-photos/programs/100/old.jpg");
        ReflectionTestUtils.setField(older, "id", 5001L);
        ReflectionTestUtils.setField(older, "uploadedAt", OffsetDateTime.parse("2026-05-08T11:00:00+09:00"));

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(programRepository.findByIdAndFacility_Id(100L, 10L)).willReturn(Optional.of(program));
        given(programPhotoRepository.findByProgram_IdOrderByUploadedAtDescIdDesc(100L))
                .willReturn(List.of(newer, older));
        given(objectStorageService.createProgramPhotoAccessUrl("http://minio:9000/program-photos/programs/100/new.jpg"))
                .willReturn("https://cdn.example.com/programs/100/new.jpg");
        given(objectStorageService.createProgramPhotoThumbnailAccessUrl("http://minio:9000/program-photos/programs/100/new.jpg"))
                .willReturn("https://cdn.example.com/programs/100/new-thumb.jpg");
        given(objectStorageService.createProgramPhotoAccessUrl("http://minio:9000/program-photos/programs/100/old.jpg"))
                .willReturn("https://cdn.example.com/programs/100/old.jpg");
        given(objectStorageService.createProgramPhotoThumbnailAccessUrl("http://minio:9000/program-photos/programs/100/old.jpg"))
                .willReturn("https://cdn.example.com/programs/100/old-thumb.jpg");

        var response = service.listProgramPhotos(UserPrincipal.create(10L), 100L);

        assertThat(response.getProgramId()).isEqualTo(100L);
        assertThat(response.getTotalCount()).isEqualTo(2);
        assertThat(response.getPhotos().get(0).getPhotoId()).isEqualTo(5002L);
        assertThat(response.getPhotos().get(0).getThumbnailUrl())
                .isEqualTo("https://cdn.example.com/programs/100/new-thumb.jpg");
        assertThat(response.getPhotos().get(1).getPhotoId()).isEqualTo(5001L);
        assertThat(response.getPhotos().get(1).getThumbnailUrl())
                .isEqualTo("https://cdn.example.com/programs/100/old-thumb.jpg");
        then(programPhotoRepository).should().findByProgram_IdOrderByUploadedAtDescIdDesc(100L);
    }

    @Test
    @DisplayName("delete single program photo")
    void deleteProgramPhoto_success() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("test-facility")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 10L);
        Program program = Program.createManual(facility, LocalDate.of(2026, 5, 8), "{\"programName\":\"test\"}");
        ReflectionTestUtils.setField(program, "id", 100L);

        ProgramPhoto photo = ProgramPhoto.create(program, "http://minio:9000/program-photos/programs/100/a.jpg");
        ReflectionTestUtils.setField(photo, "id", 5001L);

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(programRepository.findByIdAndFacility_Id(100L, 10L)).willReturn(Optional.of(program));
        given(programPhotoRepository.findByIdAndProgram_Id(5001L, 100L)).willReturn(Optional.of(photo));

        var response = service.deleteProgramPhoto(UserPrincipal.create(10L), 100L, 5001L);

        assertThat(response.getProgramId()).isEqualTo(100L);
        assertThat(response.getPhotoId()).isEqualTo(5001L);
        then(objectStorageService).should().deleteProgramPhoto("http://minio:9000/program-photos/programs/100/a.jpg");
        then(programPhotoRepository).should().delete(photo);
    }

    @Test
    @DisplayName("delete all program photos")
    void deleteAllProgramPhotos_success() {
        Facility facility = Facility.builder()
                .userId(10L)
                .name("test-facility")
                .contractStartedAt(OffsetDateTime.parse("2026-01-01T00:00:00+09:00"))
                .build();
        ReflectionTestUtils.setField(facility, "id", 10L);
        Program program = Program.createManual(facility, LocalDate.of(2026, 5, 8), "{\"programName\":\"test\"}");
        ReflectionTestUtils.setField(program, "id", 100L);

        ProgramPhoto photo1 = ProgramPhoto.create(program, "http://minio:9000/program-photos/programs/100/a.jpg");
        ReflectionTestUtils.setField(photo1, "id", 5001L);
        ProgramPhoto photo2 = ProgramPhoto.create(program, "http://minio:9000/program-photos/programs/100/b.jpg");
        ReflectionTestUtils.setField(photo2, "id", 5002L);

        given(facilityRepository.findByUserId(10L)).willReturn(Optional.of(facility));
        given(programRepository.findByIdAndFacility_Id(100L, 10L)).willReturn(Optional.of(program));
        given(programPhotoRepository.findByProgram_IdOrderByUploadedAtDescIdDesc(100L))
                .willReturn(List.of(photo1, photo2));

        var response = service.deleteAllProgramPhotos(UserPrincipal.create(10L), 100L);

        assertThat(response.getProgramId()).isEqualTo(100L);
        assertThat(response.getDeletedCount()).isEqualTo(2);
        then(objectStorageService).should().deleteProgramPhoto("http://minio:9000/program-photos/programs/100/a.jpg");
        then(objectStorageService).should().deleteProgramPhoto("http://minio:9000/program-photos/programs/100/b.jpg");
        then(programPhotoRepository).should().deleteAllInBatch(List.of(photo1, photo2));
    }
}
