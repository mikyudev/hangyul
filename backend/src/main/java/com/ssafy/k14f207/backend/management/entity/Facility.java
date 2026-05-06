package com.ssafy.k14f207.backend.management.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "facility")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Facility {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false, unique = true)
    private Long userId;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(name = "contact_phone", length = 20)
    private String contactPhone;

    @Column(name = "contact_email", length = 100)
    private String contactEmail;

    @Column(name = "contract_started_at", nullable = false)
    private OffsetDateTime contractStartedAt;

    @Column(name = "contract_ended_at")
    private OffsetDateTime contractEndedAt;

    @Column(name = "send_time")
    private LocalTime sendTime;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @Builder
    private Facility(
            Long userId,
            String name,
            String contactPhone,
            String contactEmail,
            OffsetDateTime contractStartedAt,
            OffsetDateTime contractEndedAt,
            LocalTime sendTime
    ) {
        this.userId = userId;
        this.name = name;
        this.contactPhone = contactPhone;
        this.contactEmail = contactEmail;
        this.contractStartedAt = contractStartedAt;
        this.contractEndedAt = contractEndedAt;
        this.sendTime = sendTime;
    }

    public static Facility create(
            Long userId,
            String name,
            String contactPhone,
            String contactEmail,
            OffsetDateTime contractStartedAt,
            OffsetDateTime contractEndedAt,
            LocalTime sendTime
    ) {
        OffsetDateTime now = OffsetDateTime.now();
        Facility facility = Facility.builder()
                .userId(userId)
                .name(name)
                .contactPhone(contactPhone)
                .contactEmail(contactEmail)
                .contractStartedAt(contractStartedAt)
                .contractEndedAt(contractEndedAt)
                .sendTime(sendTime)
                .build();
        facility.createdAt = now;
        facility.updatedAt = now;
        return facility;
    }

    public void updateProfile(
            String name,
            String contactPhone,
            String contactEmail,
            OffsetDateTime contractStartedAt,
            OffsetDateTime contractEndedAt,
            LocalTime sendTime
    ) {
        this.name = name;
        this.contactPhone = contactPhone;
        this.contactEmail = contactEmail;
        this.contractStartedAt = contractStartedAt;
        this.contractEndedAt = contractEndedAt;
        this.sendTime = sendTime;
        this.updatedAt = OffsetDateTime.now();
    }
}
