import type { ChangeEvent, Dispatch, RefObject, SetStateAction } from "react";
import type { ProgramListItem } from "../../lib/records-api";
import type { SortDirection, SortField, WorkflowPhotoUploadSnapshot } from "./workflow-cache";
import { KakaoPreviewPanel, ResultPanel, SectionEditorPanel } from "./review-panels";
import { ActionBar } from "./workflow-overlays";
import type { ProgramFilterOption, SectionKey, SendMode, UploadRow } from "./workflow-row-utils";

type BulkPhotoUploadContext = {
  selectedProgramId: number | null;
  programParticipantsLoading: boolean;
  targetCount: number;
  programs: ProgramListItem[];
  activityOptions: ProgramFilterOption[];
};

type WorkflowResultsStageProps = {
  activityFilter: string;
  activityOptions: ProgramFilterOption[];
  bulkPhotoInputRef: RefObject<HTMLInputElement | null>;
  bulkPhotoTargetCount: number;
  clearSelection: () => void;
  confirmMode: SendMode | null;
  currentPage: number;
  deletePhotoFile: (uploadId: string, fileId: string) => Promise<void>;
  deletePhotoUpload: (uploadId: string) => Promise<void>;
  expandedPhotoUploadIds: Set<string>;
  filteredRows: UploadRow[];
  filteredSelectedCount: number;
  filteredSendableCount: number;
  goToNextNotable: () => void;
  goToPrevNotable: () => void;
  handleBulkPhotoChange: (event: ChangeEvent<HTMLInputElement>, context: BulkPhotoUploadContext) => void | Promise<void>;
  handleOpenSendSelected: (mode: SendMode) => void;
  notablePosition: number;
  pageCount: number;
  pagedRows: UploadRow[];
  photoDeletingIds: Set<string>;
  photoError: string | null;
  photoHistoryOpen: boolean;
  photoUploadEnabled: boolean;
  photoUploadHistory: WorkflowPhotoUploadSnapshot[];
  photoUploading: boolean;
  programParticipantsLoading: boolean;
  programs: ProgramListItem[];
  selectedCount: number;
  selectedId?: string;
  selectedProgramId: number | null;
  selectedRow?: UploadRow;
  sendableCount: number;
  setActivityFilter: Dispatch<SetStateAction<string>>;
  setPage: Dispatch<SetStateAction<number>>;
  setPhotoError: Dispatch<SetStateAction<string | null>>;
  sortDirection: SortDirection;
  sortField: SortField;
  toggleAllChecked: () => void;
  togglePhotoHistory: () => void;
  togglePhotoUpload: (uploadId: string) => void;
  toggleRowChecked: (id: string) => void;
  totalNotable: number;
  updateRowSection: (residentId: string, key: SectionKey, field: "summary" | "notable", value: string) => void;
  updateSort: (field: SortField) => void;
  selectRow: (id: string) => void;
};

export function WorkflowResultsStage({
  activityFilter,
  activityOptions,
  bulkPhotoInputRef,
  bulkPhotoTargetCount,
  clearSelection,
  confirmMode,
  currentPage,
  deletePhotoFile,
  deletePhotoUpload,
  expandedPhotoUploadIds,
  filteredRows,
  filteredSelectedCount,
  filteredSendableCount,
  goToNextNotable,
  goToPrevNotable,
  handleBulkPhotoChange,
  handleOpenSendSelected,
  notablePosition,
  pageCount,
  pagedRows,
  photoDeletingIds,
  photoError,
  photoHistoryOpen,
  photoUploadEnabled,
  photoUploadHistory,
  photoUploading,
  programParticipantsLoading,
  programs,
  selectedCount,
  selectedId,
  selectedProgramId,
  selectedRow,
  sendableCount,
  setActivityFilter,
  setPage,
  setPhotoError,
  sortDirection,
  sortField,
  toggleAllChecked,
  togglePhotoHistory,
  togglePhotoUpload,
  toggleRowChecked,
  totalNotable,
  updateRowSection,
  updateSort,
  selectRow,
}: WorkflowResultsStageProps) {
  return (
    <div className="flex flex-col gap-2 pb-28">
      <div className="grid min-w-[860px] grid-cols-[minmax(280px,0.95fr)_minmax(320px,1.2fr)_minmax(260px,0.85fr)] items-start gap-3 bg-white">
        <ResultPanel
          filteredCount={filteredRows.length}
          pagedRows={pagedRows}
          selectedId={selectedId}
          sortField={sortField}
          sortDirection={sortDirection}
          page={currentPage}
          pageCount={pageCount}
          bulkPhotoTargetCount={bulkPhotoTargetCount}
          bulkPhotoInputRef={bulkPhotoInputRef}
          photoUploadHistory={photoUploadHistory}
          photoHistoryOpen={photoHistoryOpen}
          expandedPhotoUploadIds={expandedPhotoUploadIds}
          photoDeletingIds={photoDeletingIds}
          photoUploading={photoUploading}
          activityFilter={activityFilter}
          activityOptions={activityOptions}
          selectedCount={filteredSelectedCount}
          sendableCount={filteredSendableCount}
          programParticipantsLoading={programParticipantsLoading}
          onActivityChange={(value) => {
            setActivityFilter(value);
            setPage(1);
            setPhotoError(null);
          }}
          onSelectRow={selectRow}
          onToggleRowChecked={toggleRowChecked}
          onToggleAllChecked={toggleAllChecked}
          onSort={updateSort}
          onPageChange={setPage}
          onBulkPhotoClick={() => {
            if (selectedProgramId === null) {
              setPhotoError("먼저 상단 필터에서 프로그램을 선택해 주세요.");
              return;
            }
            if (programParticipantsLoading) {
              setPhotoError("프로그램 참가자 정보를 확인하는 중입니다. 잠시 후 다시 시도해 주세요.");
              return;
            }
            setPhotoError(null);
            bulkPhotoInputRef.current?.click();
          }}
          onBulkPhotoChange={(event) =>
            handleBulkPhotoChange(event, {
              selectedProgramId,
              programParticipantsLoading,
              targetCount: bulkPhotoTargetCount,
              programs,
              activityOptions,
            })
          }
          onTogglePhotoHistory={togglePhotoHistory}
          onTogglePhotoUpload={togglePhotoUpload}
          onDeletePhotoUpload={(uploadId) => {
            void deletePhotoUpload(uploadId);
          }}
          onDeletePhotoFile={(uploadId, fileId) => {
            void deletePhotoFile(uploadId, fileId);
          }}
          photoUploadEnabled={photoUploadEnabled}
          photoError={photoError}
          onDismissPhotoError={() => setPhotoError(null)}
        />

        <SectionEditorPanel
          selectedResident={selectedRow}
          notablePosition={notablePosition}
          totalNotable={totalNotable}
          onPrevNotable={goToPrevNotable}
          onNextNotable={goToNextNotable}
          onResidentSectionChange={updateRowSection}
        />

        <KakaoPreviewPanel resident={selectedRow} />
      </div>

      <ActionBar
        activeMode={confirmMode}
        selectedCount={selectedCount}
        sendableCount={sendableCount}
        onImmediateSend={() => handleOpenSendSelected("immediate")}
        onScheduledSend={() => handleOpenSendSelected("scheduled")}
        onClearSelection={clearSelection}
      />
    </div>

  );
}
