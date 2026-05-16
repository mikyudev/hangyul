import { type ChangeEvent, type RefObject } from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarHeart,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsUpDown,
  CircleSlash,
  ListChecks,
  Loader2,
  MessageCircle,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { EvergreenLogoMark } from "../logo-text";
import kakaoSquare from "../../../assets/kakao/kakao-square.svg";
import { type SortDirection, type SortField, type WorkflowPhotoUploadSnapshot } from "./workflow-cache";
import {
  SECTION_KEYS,
  derivedStatus,
  hasRealNotable,
  sectionLabels,
  statusDotColor,
  type ProgramFilterOption,
  type ReviewStatus,
  type SectionKey,
  type SectionState,
  type UploadRow,
} from "./workflow-row-utils";
function StatusBadge({ status }: { status: ReviewStatus }) {
  return (
    <span
      role="img"
      aria-label={status}
      title={status}
      className={`inline-block h-2.5 w-2.5 rounded-full ${statusDotColor[status]}`}
    />
  );
}
function SectionStateBadge({
  section,
  disabled,
  withLabel = false,
}: {
  section: SectionState;
  disabled: boolean;
  withLabel?: boolean;
}) {
  if (disabled) {
    return <span className="text-[12px] text-[#A8B1BF]">—</span>;
  }
  const hasNotable = hasRealNotable(section);
  const label = hasNotable ? "특이사항" : "정상";
  const color = hasNotable ? statusDotColor["특이사항"] : statusDotColor["정상"];

  if (withLabel) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden className={`inline-block h-2.5 w-2.5 rounded-full ${color}`} />
        <span className="text-[13.5px] text-[#172033]" style={{ fontWeight: 720 }}>
          {label}
        </span>
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`inline-block h-2.5 w-2.5 rounded-full ${color}`}
    />
  );
}
function SectionCell({ section, disabled }: { section: SectionState; disabled: boolean }) {
  if (disabled) {
    return <span className="text-[13px] text-[#A8B1BF]">—</span>;
  }
  return <SectionStateBadge section={section} disabled={false} />;
}

function SortableHeader({
  label,
  field,
  activeField,
  direction,
  onSort,
  className,
}: {
  label: string;
  field: SortField;
  activeField: SortField;
  direction: SortDirection;
  onSort: (field: SortField) => void;
  className?: string;
}) {
  const active = activeField === field;
  const Icon = active ? (direction === "asc" ? ArrowUp : ArrowDown) : ChevronsUpDown;

  return (
    <th className={`border-r border-[#D8DEE8] px-2 py-2 ${className ?? ""}`}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className="flex w-full items-center justify-between gap-1 text-left text-[12.5px] text-[#4F5968] transition hover:text-[#172033]"
        style={{ fontWeight: active ? 820 : 760 }}
      >
        <span className="whitespace-nowrap">{label}</span>
        <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-[#263247]" : "text-[#9AA5B3]"}`} />
      </button>
    </th>
  );
}

function KakaoPreview({
  resident,
}: {
  resident?: UploadRow;
}) {
  const isError = resident?.status === "오류";
  const elderName = resident?.name ?? "OOO";
  const guardianName = "보호자";

  const renderSummary = (key: SectionKey) => {
    if (!resident) return "";
    return resident.sections[key].summary;
  };

  const renderNotable = (key: SectionKey) => {
    if (!resident) return "";
    return resident.sections[key].notable;
  };

  return (
    <div className="border border-[#D8DEE8] bg-[#DCE0E4] p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white">
          <EvergreenLogoMark className="h-6 w-6" title="한결" />
        </span>
        <p className="text-[13px] text-[#172033]" style={{ fontWeight: 760 }}>
          한결 어르신 안부톡
        </p>
      </div>

      <div className="relative bg-white">
        <span className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#3A2D17] text-[9px] text-[#FCE96A]" style={{ fontWeight: 720 }}>
          kakao
        </span>
        <div className="bg-[#FCE96A] px-4 py-2">
          <p className="text-[13.5px] text-[#3A2D17]" style={{ fontWeight: 720 }}>
            알림톡 도착
          </p>
        </div>
        {isError ? (
          <div className="px-4 py-4 text-[13.5px]">
            <p className="text-[#B94A48]">원본 자료 오류로 발송되지 않습니다.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center gap-1.5 px-4 pb-2 pt-4">
              <CalendarHeart className="h-9 w-9 text-[#3A2D17]" strokeWidth={1.5} />
              <p className="text-[16px] text-[#172033]" style={{ fontWeight: 820 }}>
                오늘 어르신 소식
              </p>
            </div>
            <hr className="mx-4 border-t border-[#E3E7EE]" />
            <div className="space-y-2 px-4 py-3 text-[12.5px] leading-relaxed text-[#172033]">
              <p>
                <span style={{ fontWeight: 720 }}>{guardianName}</span>님, 오늘{" "}
                <span style={{ fontWeight: 720 }}>{elderName}</span> 어르신의 케어 내용입니다.
              </p>
              {SECTION_KEYS.map((key) => {
                const summary = renderSummary(key);
                const notable = renderNotable(key);
                return (
                  <div key={key}>
                    <p className="text-[#172033]" style={{ fontWeight: 720 }}>
                      ▶ {sectionLabels[key]}
                    </p>
                    {summary ? (
                      <p className="mt-0.5 text-[#263247]" style={{ fontWeight: 650 }}>
                        {summary}
                      </p>
                    ) : null}
                    {notable ? (
                      <p className="mt-0.5 text-[#9A3F00]" style={{ fontWeight: 760 }}>
                        {notable}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function SectionEditorPanel({
  selectedResident,
  notablePosition,
  totalNotable,
  onPrevNotable,
  onNextNotable,
  onResidentSectionChange,
}: {
  selectedResident?: UploadRow;
  notablePosition: number;
  totalNotable: number;
  onPrevNotable: () => void;
  onNextNotable: () => void;
  onResidentSectionChange: (residentId: string, key: SectionKey, field: "summary" | "notable", value: string) => void;
}) {
  const isError = selectedResident?.status === "오류";
  const hasNav = totalNotable > 0;

  return (
    <section className="flex flex-col border border-[#D8DEE8] bg-white shadow-[0_14px_30px_-28px_rgba(20,35,58,0.55)]">
      <header className="flex min-h-[56px] flex-wrap items-center justify-between gap-2 border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <MessageCircle className="h-5 w-5 shrink-0 text-[#263247]" />
          <h2 className="truncate text-[17px] text-[#172033]" style={{ fontWeight: 780 }}>
            알림톡 내용 편집
          </h2>
          {hasNav ? (
            <span className="text-[13px] tabular-nums text-[#687383]">
              · 특이사항 <span className="text-[#172033]" style={{ fontWeight: 720 }}>{notablePosition || 0}</span> / {totalNotable}
            </span>
          ) : null}
        </div>
        {hasNav ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onPrevNotable}
              className="inline-flex h-8 items-center gap-1 border border-[#C9D1DC] bg-white px-2.5 text-[12px] text-[#263247] transition hover:bg-[#F4F6F8]"
              style={{ fontWeight: 720 }}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              이전
            </button>
            <button
              type="button"
              onClick={onNextNotable}
              className="inline-flex h-8 items-center gap-1 border border-[#263247] bg-[#263247] px-2.5 text-[12px] text-white transition hover:bg-[#172033]"
              style={{ fontWeight: 720 }}
            >
              다음
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </header>

      <div className="space-y-3 px-5 pb-5 pt-2">
        {!selectedResident ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center gap-2 border border-dashed border-[#D8DEE8] bg-[#FAFBFC] p-8 text-center">
            <CheckCircle2 className="h-9 w-9 text-[#3F7251]" />
            <p className="text-[15px] text-[#4E5866]" style={{ fontWeight: 720 }}>
              검토할 특이사항이 없습니다
            </p>
            <p className="text-[13px] leading-relaxed text-[#7A8898]">
              모든 입소자가 정상 상태입니다. 그대로 발송하시거나 표에서 다른 입소자를 직접 선택할 수 있습니다.
            </p>
          </div>
        ) : isError ? (
          <div className="border border-[#E8C8C6] bg-[#FCEEEE] p-4">
            <p className="text-[18px] text-[#172033]" style={{ fontWeight: 800 }}>
              {selectedResident.name}
            </p>
            <div className="mt-2 flex items-start gap-2 text-[13px] leading-relaxed text-[#B94A48]">
              <CircleSlash className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                원본 자료에 오류가 있어 보호자에게 발송되지 않습니다. 문서를 다시 업로드해 주세요.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div>
              <p className="text-[20px] text-[#172033]" style={{ fontWeight: 820 }}>
                {selectedResident.name}
              </p>
              <div className="mt-2.5 space-y-2">
                {SECTION_KEYS.map((key) => {
                  const section = selectedResident.sections[key];
                  // 색상은 실제 특이사항(백엔드 fallback 제외) 유무로 결정.
                  // 텍스트박스는 항상 표시하며 버튼 없이 직접 수정만 허용.
                  const hasNotable = hasRealNotable(section);
                  return (
                    <section
                      key={key}
                      className={`border ${
                        hasNotable ? "border-[#E1B05A] bg-[#FFFAEC]" : "border-[#E3E7EE] bg-white"
                      }`}
                    >
                      <header className="flex items-center justify-between px-4 py-2.5">
                        <span className="text-[15px] text-[#172033]" style={{ fontWeight: 720 }}>
                          {sectionLabels[key]}
                        </span>
                        <SectionStateBadge section={section} disabled={false} withLabel />
                      </header>
                      <div className="space-y-3 border-t border-[#E3E7EE] bg-white p-4">
                        <div>
                          <span className="block text-[12.5px] text-[#7A8898]" style={{ fontWeight: 720 }}>
                            요약
                          </span>
                          <p className="mt-1 text-[14px] leading-relaxed text-[#4E5866]">
                            {section.summary}
                          </p>
                        </div>
                        <label className="block">
                          <span className="mb-1.5 block text-[12.5px] text-[#334155]" style={{ fontWeight: 800 }}>
                            특이사항 (직접 수정 가능)
                          </span>
                          <textarea
                            value={section.notable}
                            onChange={(event) =>
                              onResidentSectionChange(
                                selectedResident.id,
                                key,
                                "notable",
                                event.target.value,
                              )
                            }
                            className="min-h-[96px] w-full resize-none border-2 border-[#475569] bg-white p-2.5 text-[14px] leading-relaxed text-[#182235] outline-none transition focus:border-[#1F2937] focus:ring-2 focus:ring-[#1F2937]/15"
                            style={{ fontWeight: 700 }}
                          />
                        </label>
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export function KakaoPreviewPanel({ resident }: { resident?: UploadRow }) {
  return (
    <section className="flex flex-col border border-[#D8DEE8] bg-white shadow-[0_14px_30px_-28px_rgba(20,35,58,0.55)]">
      <header className="flex min-h-[56px] items-center gap-2 border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-2">
        <img src={kakaoSquare} alt="" aria-hidden className="h-5 w-5 shrink-0" />
        <h2 className="truncate text-[17px] text-[#172033]" style={{ fontWeight: 780 }}>
          카카오톡 미리보기
        </h2>
        {resident ? (
          <span className="truncate text-[13px] text-[#687383]">
            · {resident.name} 보호자님께 발송
          </span>
        ) : null}
      </header>
      <div className="px-5 pb-5 pt-2">
        {!resident ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center gap-2 border border-dashed border-[#D8DEE8] bg-[#FAFBFC] p-8 text-center">
            <Send className="h-8 w-8 text-[#9AA5B3]" />
            <p className="text-[15px] text-[#4E5866]" style={{ fontWeight: 720 }}>
              미리볼 입소자가 없습니다
            </p>
            <p className="text-[13px] leading-relaxed text-[#7A8898]">
              왼쪽 표에서 입소자를 선택하면 여기에 발송 메시지가 표시됩니다.
            </p>
          </div>
        ) : (
          <KakaoPreview resident={resident} />
        )}
      </div>
    </section>
  );
}

export function ResultPanel({
  filteredCount,
  pagedRows,
  selectedId,
  sortField,
  sortDirection,
  page,
  pageCount,
  bulkPhotoTargetCount,
  bulkPhotoInputRef,
  photoUploadHistory,
  photoHistoryOpen,
  expandedPhotoUploadIds,
  photoDeletingIds,
  photoUploading,
  activityFilter,
  activityOptions,
  selectedCount,
  sendableCount,
  programParticipantsLoading,
  onActivityChange,
  onSelectRow,
  onToggleRowChecked,
  onToggleAllChecked,
  onSort,
  onPageChange,
  onBulkPhotoClick,
  onBulkPhotoChange,
  onTogglePhotoHistory,
  onTogglePhotoUpload,
  onDeletePhotoUpload,
  onDeletePhotoFile,
  photoUploadEnabled,
  photoError,
  onDismissPhotoError,
}: {
  filteredCount: number;
  pagedRows: UploadRow[];
  selectedId?: string;
  sortField: SortField;
  sortDirection: SortDirection;
  page: number;
  pageCount: number;
  bulkPhotoTargetCount: number;
  bulkPhotoInputRef: RefObject<HTMLInputElement | null>;
  photoUploadHistory: WorkflowPhotoUploadSnapshot[];
  photoHistoryOpen: boolean;
  expandedPhotoUploadIds: Set<string>;
  photoDeletingIds: Set<string>;
  photoUploading: boolean;
  activityFilter: string;
  activityOptions: ProgramFilterOption[];
  selectedCount: number;
  sendableCount: number;
  programParticipantsLoading: boolean;
  onActivityChange: (value: string) => void;
  onSelectRow: (id: string) => void;
  onToggleRowChecked: (id: string) => void;
  onToggleAllChecked: () => void;
  onSort: (field: SortField) => void;
  onPageChange: (page: number) => void;
  onBulkPhotoClick: () => void;
  onBulkPhotoChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onTogglePhotoHistory: () => void;
  onTogglePhotoUpload: (uploadId: string) => void;
  onDeletePhotoUpload: (uploadId: string) => void;
  onDeletePhotoFile: (uploadId: string, fileId: string) => void;
  photoUploadEnabled: boolean;
  photoError: string | null;
  onDismissPhotoError: () => void;
}) {
  const bulkButtonDisabled = programParticipantsLoading || bulkPhotoTargetCount === 0 || !photoUploadEnabled;
  const bulkButtonTitle =
    activityFilter === "전체"
      ? "먼저 프로그램을 선택해 주세요"
      : programParticipantsLoading
        ? "프로그램 참가자 정보를 확인하는 중입니다"
        : bulkPhotoTargetCount === 0
          ? "선택한 프로그램의 사진 첨부 대상이 없습니다"
          : undefined;
  return (
    <section className="flex flex-col border border-[#D8DEE8] bg-white shadow-[0_14px_30px_-28px_rgba(20,35,58,0.55)]">
      <header className="flex min-h-[56px] items-center gap-2 border-b border-[#D8DEE8] bg-[#FAFBFC] px-5 py-2">
        <ListChecks className="h-5 w-5 shrink-0 text-[#263247]" />
        <h2 className="truncate text-[17px] text-[#172033]" style={{ fontWeight: 780 }}>
          입소자별 결과
        </h2>
        <span className="text-[13px] text-[#687383]">
          · 총 <span className="text-[#172033]" style={{ fontWeight: 720 }}>{filteredCount}명</span>
        </span>
      </header>

      <div className="flex items-center justify-between gap-3 border-b border-[#E3E7EE] bg-white px-5 py-3">
        <label className="flex min-w-0 flex-1 items-center gap-2">
          <span className="shrink-0 whitespace-nowrap text-[11.5px] text-[#707A89]" style={{ fontWeight: 720 }}>
            프로그램
          </span>
          <select
            value={activityFilter}
            onChange={(event) => onActivityChange(event.target.value)}
            className="h-9 min-w-0 flex-1 appearance-none border border-[#CAD3DF] bg-white px-2.5 pr-7 text-[12.5px] text-[#182235] outline-none transition focus:border-[#586A91] focus:ring-2 focus:ring-[#586A91]/12"
          >
            {activityOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={onBulkPhotoClick}
          disabled={bulkButtonDisabled}
          title={bulkButtonTitle}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap bg-[#263247] px-3 text-[12.5px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:opacity-50"
          style={{ fontWeight: 720 }}
        >
          <Camera className="h-4 w-4" />
          {photoUploading ? "사진 첨부 중" : programParticipantsLoading ? "참가자 확인 중" : `${bulkPhotoTargetCount}명에게 사진 첨부`}
        </button>
        <input
          ref={bulkPhotoInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={onBulkPhotoChange}
          className="hidden"
        />
      </div>

      {photoError ? (
        <div className="flex items-center justify-between gap-2 border-b border-[#F5C6CB] bg-[#FEF2F2] px-3 py-2">
          <p className="text-[12.5px] text-[#B91C1C]">{photoError}</p>
          <button
            type="button"
            onClick={onDismissPhotoError}
            aria-label="닫기"
            className="flex h-5 w-5 items-center justify-center text-[#B91C1C] hover:opacity-70"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : null}

      {photoUploadHistory.length > 0 ? (
        <div className="border-b border-[#D8DEE8] bg-[#F3F5F8]">
          <button
            type="button"
            onClick={onTogglePhotoHistory}
            className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left transition hover:bg-[#E8EDF4]"
            aria-expanded={photoHistoryOpen}
          >
            <span className="flex min-w-0 items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#263247]" />
              <span className="min-w-0 truncate text-[12px] text-[#263247]" style={{ fontWeight: 760 }}>
                사진 첨부 내역 {photoUploadHistory.length}건
              </span>
            </span>
            {photoHistoryOpen ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#687383]" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#687383]" />
            )}
          </button>
          {photoHistoryOpen ? (
            <ul className="border-t border-[#D8DEE8] bg-white">
              {photoUploadHistory.map((upload) => {
                const uploadFiles = upload.files ?? [];
                const visiblePhotoCount = uploadFiles.length || upload.photoCount;
                const uploadOpen = expandedPhotoUploadIds.has(upload.id);
                const uploadDeleting = uploadFiles.some((file) => photoDeletingIds.has(`${upload.id}:${file.id}`));
                return (
                  <li key={upload.id} className="border-b border-[#E3E7EE] last:border-b-0 text-[12px] text-[#263247]">
                    <div className="flex items-center gap-1 px-3 py-1.5 transition hover:bg-[#F7FAFE]">
                      <button
                        type="button"
                        onClick={() => onTogglePhotoUpload(upload.id)}
                        className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 text-left"
                        aria-expanded={uploadOpen}
                      >
                        <span className="min-w-0 truncate" style={{ fontWeight: 720 }}>
                          {upload.programName}
                        </span>
                        <span className="shrink-0 whitespace-nowrap text-[#687383]">
                          {upload.targetCount}명 · 사진 {visiblePhotoCount}장
                        </span>
                        {uploadOpen ? (
                          <ChevronUp className="h-3 w-3 shrink-0 text-[#7A8898]" />
                        ) : (
                          <ChevronDown className="h-3 w-3 shrink-0 text-[#7A8898]" />
                        )}
                      </button>
                    </div>
                    {uploadOpen ? (
                      <div className="border-t border-[#EEF1F5] bg-[#FAFBFC] px-3 py-1.5">
                        {uploadFiles.length > 1 ? (
                          <div className="mb-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => onDeletePhotoUpload(upload.id)}
                              disabled={uploadDeleting}
                              className="inline-flex h-5 items-center gap-1 border border-[#E5B8B8] bg-white px-1.5 text-[10.5px] text-[#B23A3A] transition hover:bg-[#FFF5F5] disabled:cursor-not-allowed disabled:opacity-50"
                              title="이 첨부 내역의 사진 전체 삭제"
                            >
                              {uploadDeleting ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <Trash2 className="h-2.5 w-2.5" />}
                              전체삭제
                            </button>
                          </div>
                        ) : null}
                        <ul className="flex flex-wrap gap-1.5">
                          {uploadFiles.map((file) => {
                            const deletingKey = `${upload.id}:${file.id}`;
                            const deleting = photoDeletingIds.has(deletingKey);
                            return (
                              <li
                                key={file.id}
                                className="inline-flex h-6 max-w-full items-center gap-1 border border-[#D8DEE8] bg-white pl-2 pr-1 text-[11.5px] text-[#4E5866]"
                              >
                                <span className="max-w-[180px] truncate" title={file.fileName}>
                                  {file.fileName}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onDeletePhotoFile(upload.id, file.id)}
                                  disabled={deleting}
                                  className="inline-flex h-4 w-4 items-center justify-center text-[#B23A3A] transition hover:bg-[#FFF5F5] disabled:cursor-not-allowed disabled:opacity-50"
                                  aria-label={`${file.fileName} 삭제`}
                                  title="첨부 사진 삭제"
                                >
                                  {deleting ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="overflow-x-hidden">
        {pagedRows.length > 0 ? (
          <table className="w-full table-fixed border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-[#EEF1F5] text-[13px] text-[#4F5968]">
              <tr>
                <th className="w-[40px] border-r border-[#D8DEE8] px-1 py-3 text-center">
                  <input
                    type="checkbox"
                    aria-label="전체 선택"
                    checked={sendableCount > 0 && selectedCount === sendableCount}
                    ref={(node) => {
                      if (node) node.indeterminate = selectedCount > 0 && selectedCount < sendableCount;
                    }}
                    onChange={onToggleAllChecked}
                    disabled={sendableCount === 0}
                    className="h-4 w-4 cursor-pointer accent-[#263247] disabled:cursor-not-allowed"
                  />
                </th>
                <SortableHeader label="이름 / 호실" field="name" activeField={sortField} direction={sortDirection} onSort={onSort} className="w-auto" />
                <th className="w-[44px] border-r border-[#D8DEE8] px-1 py-3 text-center text-[11.5px] text-[#4F5968]" style={{ fontWeight: 760 }}>
                  건강
                </th>
                <th className="w-[60px] border-r border-[#D8DEE8] px-1 py-3 text-center text-[11.5px] text-[#4F5968]" style={{ fontWeight: 760 }}>
                  식사·활동
                </th>
                <SortableHeader label="발송" field="status" activeField={sortField} direction={sortDirection} onSort={onSort} className="w-[56px]" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E7EE] border-t border-[#E3E7EE]">
              {pagedRows.map((row) => {
                const isError = row.status === "오류";
                return (
                  <tr
                    key={row.id}
                    onClick={() => onSelectRow(row.id)}
                    className={`cursor-pointer text-[14px] transition hover:bg-[#F7FAFE] ${
                      selectedId === row.id ? "bg-[#EEF4FF]" : "bg-white"
                    }`}
                  >
                    <td
                      className="border-r border-[#E3E7EE] px-1 py-2.5 text-center"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        aria-label={`${row.name} 선택`}
                        checked={row.selected}
                        onChange={() => onToggleRowChecked(row.id)}
                        disabled={isError}
                        className="h-4 w-4 cursor-pointer accent-[#263247] disabled:cursor-not-allowed disabled:opacity-40"
                      />
                    </td>
                    <td className="border-r border-[#E3E7EE] px-3 py-2.5">
                      <p className="truncate text-[15px] text-[#172033]" style={{ fontWeight: 800 }}>
                        {row.name}
                      </p>
                      {(row.floor || row.room) ? (
                        <p className="mt-0.5 truncate text-[12px] text-[#687383]">
                          {[row.floor, row.room].filter(Boolean).join(" · ")}
                        </p>
                      ) : null}
                    </td>
                    <td className="border-r border-[#E3E7EE] px-1 py-1.5 text-center">
                      <SectionCell section={row.sections.health} disabled={isError} />
                    </td>
                    <td className="border-r border-[#E3E7EE] px-1 py-1.5 text-center">
                      <SectionCell section={row.sections.activity} disabled={isError} />
                    </td>
                    <td className="px-1 py-1.5 text-center">
                      <StatusBadge status={derivedStatus(row)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="flex h-full items-center justify-center p-10 text-center text-[14px] text-[#687383]">
            {programParticipantsLoading
              ? "프로그램 참가자를 불러오는 중입니다."
              : "조건에 맞는 결과가 없습니다. 필터를 조정해 주세요."}
          </div>
        )}
      </div>

      {pagedRows.length > 0 ? (
        <Pagination page={page} pageCount={pageCount} onPageChange={onPageChange} />
      ) : null}
    </section>
  );
}

function Pagination({
  page,
  pageCount,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}) {
  const pages = Array.from({ length: Math.min(pageCount, 5) }, (_, index) => index + 1);

  return (
    <div className="flex items-center justify-center gap-2 bg-white px-4 py-1.5">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="flex h-8 w-8 items-center justify-center border border-[#D8DEE8] bg-white text-[#4E5866] disabled:opacity-40"
          aria-label="이전 페이지"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pages.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            className={`h-8 w-8 border text-[12.5px] ${
              page === item
                ? "border-[#263247] bg-[#263247] text-white"
                : "border-[#D8DEE8] bg-white text-[#4E5866] hover:bg-[#F4F6F8]"
            }`}
            style={{ fontWeight: 720 }}
          >
            {item}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(pageCount, page + 1))}
          disabled={page === pageCount}
          className="flex h-8 w-8 items-center justify-center border border-[#D8DEE8] bg-white text-[#4E5866] disabled:opacity-40"
          aria-label="다음 페이지"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
