package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.ProgramPhoto;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProgramPhotoRepository extends JpaRepository<ProgramPhoto, Long> {

    List<ProgramPhoto> findByProgram_IdOrderByUploadedAtDescIdDesc(Long programId);

    Optional<ProgramPhoto> findByIdAndProgram_Id(Long id, Long programId);
}
