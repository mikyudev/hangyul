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
import java.time.LocalDate;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(
        name = "raw_record",
        indexes = {
                @Index(name = "idx_raw_record_resident_record_date", columnList = "resident_id, record_date"),
                @Index(name = "idx_raw_record_facility_record_date", columnList = "facility_id, record_date"),
                @Index(name = "idx_raw_record_upload_id", columnList = "upload_id")
        }
)
@Getter
@NoArgsConstructor
public class RawRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "facility_id", nullable = false)
    private Long facilityId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "upload_id", nullable = false)
    private UploadHistory uploadHistory;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resident_id")
    private Resident resident;

    @Column(name = "raw_resident_name")
    private String rawResidentName;

    @Column(name = "record_date", nullable = false)
    private LocalDate recordDate;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "raw_data", nullable = false, columnDefinition = "jsonb")
    private String rawData;

    @Enumerated(EnumType.STRING)
    @Column(name = "match_status", nullable = false)
    private MatchStatus matchStatus;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    private RawRecord(
            Long facilityId,
            UploadHistory uploadHistory,
            Resident resident,
            String rawResidentName,
            LocalDate recordDate,
            String rawData,
            MatchStatus matchStatus
    ) {
        this.facilityId = facilityId;
        this.uploadHistory = uploadHistory;
        this.resident = resident;
        this.rawResidentName = rawResidentName;
        this.recordDate = recordDate;
        this.rawData = rawData;
        this.matchStatus = matchStatus;
        this.createdAt = OffsetDateTime.now();
    }

    public static RawRecord create(
            Long facilityId,
            UploadHistory uploadHistory,
            Resident resident,
            String rawResidentName,
            LocalDate recordDate,
            String rawData,
            MatchStatus matchStatus
    ) {
        return new RawRecord(
                facilityId,
                uploadHistory,
                resident,
                rawResidentName,
                recordDate,
                rawData,
                matchStatus
        );
    }
}

