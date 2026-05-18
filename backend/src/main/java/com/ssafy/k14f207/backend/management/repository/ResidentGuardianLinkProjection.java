package com.ssafy.k14f207.backend.management.repository;

public interface ResidentGuardianLinkProjection {

    Long getResidentId();

    String getResidentName();

    String getRoom();

    Long getGuardianId();

    String getGuardianName();

    String getRelationship();

    String getConsentStatus();
}
