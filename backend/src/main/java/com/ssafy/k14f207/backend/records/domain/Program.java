package com.ssafy.k14f207.backend.records.domain;

import com.ssafy.k14f207.backend.management.entity.Facility;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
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
@Table(name = "program")
@Getter
@NoArgsConstructor
public class Program {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "facility_id", nullable = false)
    private Facility facility;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "upload_id")
    private UploadHistory uploadHistory;

    @Column(name = "target_date", nullable = false)
    private LocalDate targetDate;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "raw_data", columnDefinition = "jsonb")
    private String rawData;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    public static Program createUploaded(
            Facility facility,
            UploadHistory uploadHistory,
            LocalDate targetDate,
            String rawData
    ) {
        Program program = new Program();
        program.facility = facility;
        program.uploadHistory = uploadHistory;
        program.targetDate = targetDate;
        program.rawData = rawData;
        program.createdAt = OffsetDateTime.now();
        return program;
    }

    public static Program createManual(
            Facility facility,
            LocalDate targetDate,
            String rawData
    ) {
        return createUploaded(facility, null, targetDate, rawData);
    }

    public void replaceRawData(String rawData) {
        this.rawData = rawData;
    }
}

