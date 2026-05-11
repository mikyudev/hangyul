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
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(
        name = "monthly_program",
        uniqueConstraints = @UniqueConstraint(columnNames = {"facility_id", "month_start_date"})
)
@Getter
@NoArgsConstructor
public class MonthlyProgram {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "facility_id", nullable = false)
    private Facility facility;

    @Column(name = "month_start_date", nullable = false)
    private LocalDate monthStartDate;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "raw_data", nullable = false, columnDefinition = "jsonb")
    private String rawData;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    public static MonthlyProgram create(
            Facility facility,
            LocalDate monthStartDate,
            String rawData
    ) {
        MonthlyProgram monthlyProgram = new MonthlyProgram();
        monthlyProgram.facility = facility;
        monthlyProgram.monthStartDate = monthStartDate;
        monthlyProgram.rawData = rawData;
        OffsetDateTime now = OffsetDateTime.now();
        monthlyProgram.createdAt = now;
        monthlyProgram.updatedAt = now;
        return monthlyProgram;
    }

    public void replaceRawData(String rawData) {
        this.rawData = rawData;
        this.updatedAt = OffsetDateTime.now();
    }
}

