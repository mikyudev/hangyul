package com.ssafy.k14f207.backend.records.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(
        name = "program_participant",
        indexes = {
                @Index(name = "idx_program_participant_resident_attended", columnList = "resident_id, attended"),
                @Index(name = "idx_program_participant_program_id", columnList = "program_id")
        }
)
@Getter
@NoArgsConstructor
public class ProgramParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "program_id", nullable = false)
    private Program program;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resident_id")
    private Resident resident;

    @Column(name = "raw_resident_name", nullable = false, length = 50)
    private String rawResidentName;

    @Column(nullable = false)
    private Boolean attended;

    @Enumerated(EnumType.STRING)
    @Column(name = "match_status", nullable = false, length = 20)
    private MatchStatus matchStatus;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "raw_data", columnDefinition = "jsonb")
    private String rawData;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    public static ProgramParticipant create(
            Program program,
            Resident resident,
            String rawResidentName,
            boolean attended,
            MatchStatus matchStatus,
            String rawData
    ) {
        ProgramParticipant participant = new ProgramParticipant();
        participant.program = program;
        participant.resident = resident;
        participant.rawResidentName = rawResidentName;
        participant.attended = attended;
        participant.matchStatus = matchStatus;
        participant.rawData = rawData;
        participant.createdAt = OffsetDateTime.now();
        return participant;
    }

    public void updateResolvedResident(Resident resident) {
        this.resident = resident;
        this.matchStatus = resident == null ? MatchStatus.FAILED : MatchStatus.MANUAL_RESOLVED;
    }

    public void updateAttended(Boolean attended) {
        if (attended != null) {
            this.attended = attended;
        }
    }

    public void replaceRawData(String rawData) {
        this.rawData = rawData;
    }
}

