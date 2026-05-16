package com.ssafy.k14f207.backend.management.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(
        name = "guardian",
        indexes = {
                @Index(name = "idx_guardian_user_id", columnList = "user_id"),
                @Index(name = "idx_guardian_phone", columnList = "phone"),
                @Index(name = "idx_guardian_name_birth_date", columnList = "name, birth_date")
        }
)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Guardian {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", unique = true)
    private Long userId;

    @Column(nullable = false, length = 50)
    private String name;

    @Column(name = "birth_date")
    private LocalDate birthDate;

    @Column(nullable = false, length = 20)
    private String phone;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @Builder
    private Guardian(
            Long userId,
            String name,
            LocalDate birthDate,
            String phone
    ) {
        this.userId = userId;
        this.name = name;
        this.birthDate = birthDate;
        this.phone = phone;
    }

    public void linkUser(Long userId) {
        this.userId = userId;
    }

    public static Guardian createForBaseUpload(String name, LocalDate birthDate, String phone) {
        OffsetDateTime now = OffsetDateTime.now();
        Guardian guardian = Guardian.builder()
                .name(name)
                .birthDate(birthDate)
                .phone(phone)
                .build();
        guardian.createdAt = now;
        guardian.updatedAt = now;
        return guardian;
    }

    public void overwriteFromBaseUpload(String name, String phone) {
        this.name = name;
        this.phone = phone;
        this.updatedAt = OffsetDateTime.now();
    }

    public void updateProfile(String name, LocalDate birthDate, String phone) {
        this.name = name;
        this.birthDate = birthDate;
        this.phone = phone;
        this.updatedAt = OffsetDateTime.now();
    }
}
