package com.ssafy.k14f207.backend.nursing.entity;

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
        name = "nurse_schedule",
        uniqueConstraints = @UniqueConstraint(columnNames = {"facility_id", "week_start_date"})
)
@Getter
@NoArgsConstructor
public class NurseSchedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "facility_id", nullable = false)
    private Facility facility;

    @Column(name = "week_start_date", nullable = false)
    private LocalDate weekStartDate;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "schedule_json", nullable = false, columnDefinition = "jsonb")
    private String scheduleJson;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;
}

