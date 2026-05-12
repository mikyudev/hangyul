package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.ProgramPhoto;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProgramPhotoRepository extends JpaRepository<ProgramPhoto, Long> {

    List<ProgramPhoto> findByProgram_IdOrderByUploadedAtDescIdDesc(Long programId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            delete from ProgramPhoto ph
             where ph.program.id in :programIds
            """)
    int deleteByProgramIds(@Param("programIds") List<Long> programIds);

    @Query(
            value = """
                    select ph
                      from ProgramPhoto ph
                      join fetch ph.program p
                     where p.id in :programIds
                    """,
            countQuery = """
                    select count(ph)
                      from ProgramPhoto ph
                     where ph.program.id in :programIds
                    """
    )
    Page<ProgramPhoto> findPageByProgramIds(
            @Param("programIds") Collection<Long> programIds,
            Pageable pageable
    );

    Optional<ProgramPhoto> findByIdAndProgram_Id(Long id, Long programId);
}
