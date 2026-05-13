package com.ssafy.k14f207.backend.records.repository;

import com.ssafy.k14f207.backend.records.domain.PersonalPhoto;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PersonalPhotoRepository extends JpaRepository<PersonalPhoto, Long> {

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            delete from PersonalPhoto pp
             where pp.resident.id in :residentIds
            """)
    int deleteByResidentIds(@Param("residentIds") List<Long> residentIds);
}
