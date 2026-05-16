package com.ssafy.k14f207.backend.records.domain;

import com.ssafy.k14f207.backend.global.common.KoreaTime;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(
        name = "program_photo",
        indexes = {
                @Index(name = "idx_program_photo_program_id", columnList = "program_id")
        }
)
@Getter
@NoArgsConstructor
public class ProgramPhoto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "program_id", nullable = false)
    private Program program;

    @Column(name = "photo_url", nullable = false, length = 500)
    private String photoUrl;

    @Column(name = "uploaded_at", nullable = false)
    private OffsetDateTime uploadedAt;

    public static ProgramPhoto create(
            Program program,
            String photoUrl
    ) {
        ProgramPhoto photo = new ProgramPhoto();
        photo.program = program;
        photo.photoUrl = photoUrl;
        photo.uploadedAt = KoreaTime.now();
        return photo;
    }
}

