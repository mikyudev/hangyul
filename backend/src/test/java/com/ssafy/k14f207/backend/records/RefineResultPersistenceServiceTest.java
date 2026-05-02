package com.ssafy.k14f207.backend.records;

import com.ssafy.k14f207.backend.records.domain.RefinedRecord;
import com.ssafy.k14f207.backend.records.domain.Resident;
import com.ssafy.k14f207.backend.records.repository.Repository;
import com.ssafy.k14f207.backend.records.service.CareRecordSpecialNotesMergeService;
import com.ssafy.k14f207.backend.records.service.RefineResultItem;
import com.ssafy.k14f207.backend.records.service.RefineResultPersistenceOutcome;
import com.ssafy.k14f207.backend.records.service.RefineResultPersistenceService;
import com.ssafy.k14f207.backend.records.service.RefineResultSpecialNotes;
import com.ssafy.k14f207.backend.records.service.RefineResultStatus;
import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.then;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.mock;

@ExtendWith(MockitoExtension.class)
class RefineResultPersistenceServiceTest {

    @Mock
    private Repository refinedRecordRepository;

    @Mock
    private CareRecordSpecialNotesMergeService mergeService;

    @Test
    @DisplayName("SUCCEEDED 결과 수신 시 llm_text/current_text를 모두 최신 병합 JSON으로 저장한다")
    void persistResult_updatesBothTextsWhenDraftNotEdited() {
        Resident resident = mock(Resident.class);
        RefinedRecord refinedRecord = RefinedRecord.createDraft(
                10L,
                700L,
                resident,
                LocalDate.of(2026, 4, 30),
                "{\"v\":\"old\"}",
                "{\"v\":\"old\"}"
        );

        given(refinedRecordRepository.findByRawRecordId(700L)).willReturn(Optional.of(refinedRecord));
        given(mergeService.mergeSpecialNotes("{\"raw\":\"json\"}", new RefineResultSpecialNotes("a", null, null, null)))
                .willReturn("{\"v\":\"new\"}");

        RefineResultPersistenceService service = new RefineResultPersistenceService(refinedRecordRepository, mergeService);
        RefineResultPersistenceOutcome outcome = service.persist(
                700L,
                "{\"raw\":\"json\"}",
                new RefineResultItem(
                        700L,
                        RefineResultStatus.SUCCEEDED,
                        new RefineResultSpecialNotes("a", null, null, null),
                        null,
                        "2026-04-30T12:00:00+09:00"
                )
        );

        assertThat(outcome).isEqualTo(RefineResultPersistenceOutcome.APPLIED);
        assertThat(refinedRecord.getLlmText()).isEqualTo("{\"v\":\"new\"}");
        assertThat(refinedRecord.getCurrentText()).isEqualTo("{\"v\":\"new\"}");
        then(refinedRecordRepository).should().save(refinedRecord);
    }

    @Test
    @DisplayName("수동 편집된 초안은 current_text를 보존하고 llm_text만 갱신한다")
    void persistResult_keepsCurrentTextWhenDraftEdited() {
        Resident resident = mock(Resident.class);
        RefinedRecord refinedRecord = RefinedRecord.createDraft(
                10L,
                701L,
                resident,
                LocalDate.of(2026, 4, 30),
                "{\"v\":\"old-llm\"}",
                "{\"v\":\"old-llm\"}"
        );
        refinedRecord.editCurrentText("{\"v\":\"manual-edited\"}");

        given(refinedRecordRepository.findByRawRecordId(701L)).willReturn(Optional.of(refinedRecord));
        given(mergeService.mergeSpecialNotes(anyString(), org.mockito.ArgumentMatchers.any()))
                .willReturn("{\"v\":\"new-llm\"}");

        RefineResultPersistenceService service = new RefineResultPersistenceService(refinedRecordRepository, mergeService);
        RefineResultPersistenceOutcome outcome = service.persist(
                701L,
                "{\"raw\":\"json\"}",
                new RefineResultItem(
                        701L,
                        RefineResultStatus.SUCCEEDED,
                        new RefineResultSpecialNotes("a", null, null, null),
                        null,
                        "2026-04-30T12:00:00+09:00"
                )
        );

        assertThat(outcome).isEqualTo(RefineResultPersistenceOutcome.APPLIED);
        assertThat(refinedRecord.getLlmText()).isEqualTo("{\"v\":\"new-llm\"}");
        assertThat(refinedRecord.getCurrentText()).isEqualTo("{\"v\":\"manual-edited\"}");
        then(refinedRecordRepository).should().save(refinedRecord);
    }

    @Test
    @DisplayName("동일 결과 재수신 시 저장을 생략한다 (멱등)")
    void persistResult_skipsWhenMergedJsonUnchanged() {
        Resident resident = mock(Resident.class);
        RefinedRecord refinedRecord = RefinedRecord.createDraft(
                10L,
                702L,
                resident,
                LocalDate.of(2026, 4, 30),
                "{\"v\":\"same\"}",
                "{\"v\":\"same\"}"
        );

        given(refinedRecordRepository.findByRawRecordId(702L)).willReturn(Optional.of(refinedRecord));
        given(mergeService.mergeSpecialNotes(anyString(), org.mockito.ArgumentMatchers.any()))
                .willReturn("{\"v\":\"same\"}");

        RefineResultPersistenceService service = new RefineResultPersistenceService(refinedRecordRepository, mergeService);
        RefineResultPersistenceOutcome outcome = service.persist(
                702L,
                "{\"raw\":\"json\"}",
                new RefineResultItem(
                        702L,
                        RefineResultStatus.SUCCEEDED,
                        new RefineResultSpecialNotes("a", null, null, null),
                        null,
                        "2026-04-30T12:00:00+09:00"
                )
        );

        assertThat(outcome).isEqualTo(RefineResultPersistenceOutcome.SKIPPED_IDEMPOTENT);
        then(refinedRecordRepository).should(never()).save(refinedRecord);
    }
}

