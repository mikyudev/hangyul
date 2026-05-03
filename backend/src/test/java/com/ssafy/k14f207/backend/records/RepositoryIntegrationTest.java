package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.records.domain.ApprovalStatus;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.repository.SummaryProjection;
import jakarta.persistence.EntityManager;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.TestPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@TestPropertySource(properties = {
        "spring.datasource.url=${TEST_DB_URL:jdbc:postgresql://localhost:15432/appdb}",
        "spring.datasource.username=${TEST_DB_USERNAME:appuser}",
        "spring.datasource.password=${TEST_DB_PASSWORD:change-me}",
        "spring.jpa.hibernate.ddl-auto=none"
})
class RepositoryIntegrationTest {

    @Autowired
    private Repository repository;

    @Autowired
    private EntityManager entityManager;

    @Test
    @DisplayName("실제 DB에서 DRAFT 상태 초안을 최신순으로 조회한다")
    void findDraftSummaries_readsFromRealDatabase() {
        entityManager.createNativeQuery("""
                insert into users (
                    user_id, email, name, provider, user_type, email_verified, created_at, updated_at
                ) values (
                    500001, 'facility-test@example.com', '테스트시설', 'local', 'FACILITY', false, now(), now()
                )
                on conflict (user_id) do nothing
                """).executeUpdate();

        entityManager.createNativeQuery("""
                insert into facility (id, user_id, name, contract_started_at, created_at, updated_at)
                values (600001, 500001, '테스트시설', now(), now(), now())
                on conflict (id) do nothing
                """).executeUpdate();

        entityManager.createNativeQuery("""
                insert into resident (id, facility_id, name, admitted_at, created_at, updated_at)
                values (700001, 600001, '홍길동', current_date, now(), now())
                on conflict (id) do nothing
                """).executeUpdate();

        entityManager.createNativeQuery("""
                insert into upload_history (id, facility_id, kind, status, uploaded_at)
                values (800001, 600001, 'CARE_RECORD', 'DONE', now())
                on conflict (id) do nothing
                """).executeUpdate();

        entityManager.createNativeQuery("""
                insert into raw_record (
                    id, facility_id, upload_id, resident_id, raw_resident_name, record_date, raw_data, match_status, created_at
                ) values
                    (810001, 600001, 800001, 700001, '홍길동', date '2026-04-28', '{}'::jsonb, 'AUTO_MATCHED', now()),
                    (810002, 600001, 800001, 700001, '홍길동', date '2026-04-29', '{}'::jsonb, 'AUTO_MATCHED', now())
                on conflict (id) do nothing
                """).executeUpdate();

        entityManager.createNativeQuery("""
                insert into refined_record (
                    id, facility_id, raw_record_id, resident_id, record_date, llm_text, current_text, approval_status, created_at, updated_at
                ) values
                    (900001, 600001, 810001, 700001, date '2026-04-28', '{"text":"LLM-1"}'::jsonb, '{"text":"초안-1"}'::jsonb, 'DRAFT', now(), timestamptz '2026-04-29 09:00:00+09'),
                    (900002, 600001, 810002, 700001, date '2026-04-29', '{"text":"LLM-2"}'::jsonb, '{"text":"초안-2"}'::jsonb, 'DRAFT', now(), timestamptz '2026-04-29 10:00:00+09')
                on conflict (id) do update
                set
                    approval_status = excluded.approval_status,
                    current_text = excluded.current_text,
                    updated_at = excluded.updated_at
                """).executeUpdate();

        entityManager.flush();
        entityManager.clear();

        List<SummaryProjection> result = repository.findDraftSummariesByFacilityId(600001L, ApprovalStatus.DRAFT);

        assertThat(result).isNotEmpty();
        assertThat(result.get(0).getDraftId()).isEqualTo(900002L);
        assertThat(result.get(1).getDraftId()).isEqualTo(900001L);
        assertThat(result.get(0).getResidentId()).isEqualTo(700001L);
        assertThat(result.get(0).getResidentName()).isEqualTo("홍길동");
    }
}

