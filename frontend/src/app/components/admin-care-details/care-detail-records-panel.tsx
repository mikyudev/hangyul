import { useState, type Dispatch, type SetStateAction } from "react";
import {
  Activity,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  HeartPulse,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";
import { sendStatusMeta, statusMeta } from "./constants";
import type { DetailLoadState, DetailSendHistory, ResidentCareDetail, SendDetailState } from "./types";
import {
  compactSnapshotText,
  formatDateTime,
  getActivityText,
  getDetailSummary,
  getGuardianPreviewHref,
  getHealthText,
  getProgramText,
  getRecordKey,
  getSendHistoryRecordKey,
  getSentSnapshotText,
  getSnapshotSection,
  getSnapshotText,
  mergeSendHistories,
} from "./utils";

type CareDetailRecordsPanelProps = {
  selectedResident: ResidentCareDetail | null;
  detailStates: Record<string, DetailLoadState>;
  activeDetailId: string;
  setActiveDetailId: (detailId: string) => void;
  sendHistoryByDetailId: Record<string, DetailSendHistory[]>;
  sendHistoryByRecordKey: Record<string, DetailSendHistory[]>;
  expandedSendIdByDetailId: Record<string, string>;
  setExpandedSendIdByDetailId: Dispatch<SetStateAction<Record<string, string>>>;
  expandedSendBodyById: Record<string, boolean>;
  setExpandedSendBodyById: Dispatch<SetStateAction<Record<string, boolean>>>;
  sendDetailStates: Record<string, SendDetailState>;
  isLoadingSendHistory: boolean;
  sendHistoryError: string;
  loadSendDetail: (notificationId: string) => void;
  loadMorePhotos: (residentId: string, detailId: string) => void;
  resolvePhotoUrl: (residentId: string, detailId: string, photoId: number) => Promise<string>;
};

export function CareDetailRecordsPanel({
  selectedResident,
  detailStates,
  activeDetailId,
  setActiveDetailId,
  sendHistoryByDetailId,
  sendHistoryByRecordKey,
  expandedSendIdByDetailId,
  setExpandedSendIdByDetailId,
  expandedSendBodyById,
  setExpandedSendBodyById,
  sendDetailStates,
  isLoadingSendHistory,
  sendHistoryError,
  loadSendDetail,
  loadMorePhotos,
  resolvePhotoUrl,
}: CareDetailRecordsPanelProps) {
  const [openingPhotoId, setOpeningPhotoId] = useState<number | null>(null);

  const openPhoto = (residentId: string, detailId: string, photoId: number) => {
    const popup = window.open("", "_blank");
    if (popup) {
      popup.opener = null;
      popup.document.write("사진을 불러오는 중입니다.");
    }

    setOpeningPhotoId(photoId);
    resolvePhotoUrl(residentId, detailId, photoId)
      .then((photoUrl) => {
        if (popup) {
          popup.location.href = photoUrl;
          return;
        }
        window.location.href = photoUrl;
      })
      .catch(() => {
        if (popup) {
          popup.close();
        }
      })
      .finally(() => setOpeningPhotoId(null));
  };

  return (
    <section className="border border-[#D8DEE8] bg-white">
      <div className="border-b border-[#E1E6ED] p-5">
        <div>
          <p className="text-[13px] text-[#6B7785]">선택 입소자</p>
          <h2 className="mt-1 text-[26px] text-[#172033]" style={{ fontWeight: 820 }}>
            {selectedResident?.name ?? "선택 없음"}
          </h2>
          <p className="mt-1 text-[14px] text-[#6B7785]">
            {selectedResident?.latestSent && selectedResident.latestSent !== "-"
              ? `최근 ${selectedResident.latestSent}`
              : selectedResident
                ? "상세기록 없음"
                : ""}
          </p>
        </div>
      </div>

      <div className="grid gap-3 p-5">
        {(selectedResident?.details ?? []).map((detail) => {
          const expanded = activeDetailId === detail.detailId;
          const isHistoryDetail = detail.source === "history";
          const meta = statusMeta[detail.status];
          const state = selectedResident
            ? detailStates[getRecordKey(selectedResident.residentId, detail.detailId)]
            : undefined;
          const loadedDetail = state?.detail;
          const summaryText =
            state?.error ??
            (isHistoryDetail && !loadedDetail
              ? "발송 이력으로 복원한 상세기록입니다. 발송 박스를 열면 당시 보낸 내용을 확인할 수 있습니다."
              : getDetailSummary(loadedDetail));
          const sendHistory = mergeSendHistories(
            sendHistoryByDetailId[detail.detailId] ?? [],
            selectedResident
              ? sendHistoryByRecordKey[
                  getSendHistoryRecordKey(selectedResident.residentId, detail.recordDate)
                ] ?? []
              : [],
          );
          const selectedSendId = expandedSendIdByDetailId[detail.detailId] ?? "";
          const selectedSendState = selectedSendId
            ? sendDetailStates[selectedSendId]
            : undefined;
          const selectedSendHistory = sendHistory.find(
            (history) => history.notificationId === selectedSendId,
          );
          const selectedSendSnapshot = getSnapshotText(selectedSendState?.detail);
          const sendPreviewLoading =
            Boolean(selectedSendHistory) &&
            (!selectedSendState || selectedSendState.isLoading);
          const historyPreviewPlaceholder = "발송 박스를 열면 확인할 수 있습니다.";
          const healthPreviewText = selectedSendHistory
            ? sendPreviewLoading
              ? "발송 내용 불러오는 중"
              : selectedSendState?.error
                ? "확인 불가"
                : compactSnapshotText(
                    getSnapshotSection(selectedSendSnapshot, "건강간호"),
                  ) ?? "발송 본문에서 확인"
            : isHistoryDetail
              ? historyPreviewPlaceholder
              : state?.error
              ? "확인 불가"
              : getHealthText(loadedDetail);
          const activityPreviewText = selectedSendHistory
            ? sendPreviewLoading
              ? "발송 내용 불러오는 중"
              : selectedSendState?.error
                ? "확인 불가"
                : compactSnapshotText(
                    getSnapshotSection(selectedSendSnapshot, "식사신체활동"),
                  ) ?? "발송 본문에서 확인"
            : isHistoryDetail
              ? historyPreviewPlaceholder
              : state?.error
              ? "확인 불가"
              : getActivityText(loadedDetail);
          const programPreviewText = selectedSendHistory
            ? sendPreviewLoading
              ? "발송 내용 불러오는 중"
              : selectedSendState?.error
                ? "확인 불가"
                : compactSnapshotText(
                    getSnapshotSection(selectedSendSnapshot, "프로그램"),
                  ) ?? "발송 본문에서 확인"
            : isHistoryDetail
              ? historyPreviewPlaceholder
              : state?.error
              ? "확인 불가"
              : getProgramText(loadedDetail);

          return (
            <div key={detail.detailId}>
              <button
                type="button"
                onClick={() => setActiveDetailId(expanded ? "" : detail.detailId)}
                className={`flex min-h-12 w-full items-center gap-3 border px-4 py-2 text-left transition ${
                  expanded
                    ? "border-[#3F7251] bg-[#F4FAF6]"
                    : "border-[#E1E6ED] bg-white hover:border-[#C7DBCC] hover:bg-[#FAFCFA]"
                }`}
              >
                <span className={`rounded px-2.5 py-1 text-[12px] ${meta.className}`}>
                  {meta.label}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[14px] text-[#4E5866]">
                  <CalendarDays className="h-4 w-4" />
                  {detail.recordDate}
                </span>
                <span className="ml-auto hidden text-[13px] text-[#6B7785] sm:inline">
                  {isLoadingSendHistory
                    ? "발송 확인 중"
                    : sendHistory.length > 0
                      ? `발송 ${sendHistory.length}건`
                      : `상세 ID ${detail.detailId}`}
                </span>
                {expanded ? (
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#6B7785]" />
                ) : (
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#6B7785]" />
                )}
              </button>

              {expanded ? (
                <article className="border-x border-b border-[#E1E6ED] bg-[#FAFBFD] p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded px-2.5 py-1 text-[12px] ${meta.className}`}>
                          {meta.label}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[13px] text-[#6B7785]">
                          <CalendarDays className="h-4 w-4" />
                          {detail.recordDate}
                        </span>
                        {detail.updatedAt ? (
                          <span className="text-[13px] text-[#6B7785]">
                            갱신 {formatDateTime(detail.updatedAt)}
                          </span>
                        ) : null}
                      </div>

                      <h3
                        className="mt-3 text-[21px] leading-snug text-[#172033]"
                        style={{ fontWeight: 800 }}
                      >
                        {selectedResident?.name} 어르신 상세 정보
                      </h3>
                      <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-[#4E5866]">
                        {summaryText}
                      </p>
                    </div>

                    {state?.isLoading ? (
                      <span className="inline-flex h-10 shrink-0 items-center gap-2 border border-[#C8D4E1] bg-white px-3 text-[13px] text-[#6B7785]">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        본문 로딩
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-5 border border-[#D8DEE8] bg-white p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-[13px] text-[#6B7785]">발송 이력</p>
                        <p
                          className="mt-1 text-[17px] leading-snug text-[#172033]"
                          style={{ fontWeight: 800 }}
                        >
                          {sendHistory.length > 0
                            ? `총 ${sendHistory.length}건`
                            : "아직 연결된 발송 이력이 없습니다"}
                        </p>
                      </div>
                      <span className="text-[12px] text-[#6B7785]">
                        같은 상세기록으로 보낸 알림톡을 시간순으로 표시합니다.
                      </span>
                    </div>

                    {isLoadingSendHistory ? (
                      <div className="mt-3 flex items-center gap-2 border border-[#E1E6ED] bg-[#FAFBFD] px-3 py-2 text-[13px] text-[#6B7785]">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        발송 이력 확인 중
                      </div>
                    ) : sendHistoryError ? (
                      <p className="mt-3 border border-[#E8C1C1] bg-[#FFF5F5] px-3 py-2 text-[13px] text-[#B94242]">
                        {sendHistoryError}
                      </p>
                    ) : sendHistory.length > 0 ? (
                      <div className="mt-3 space-y-2">
                        {sendHistory.map((history, index) => {
                          const sendMeta = sendStatusMeta[history.status];
                          const selected = history.notificationId === selectedSendId;
                          const sendOrder = sendHistory.length - index;
                          return (
                            <div key={history.notificationId}>
                              <button
                                type="button"
                                onClick={() => {
                                  setExpandedSendIdByDetailId((current) => {
                                    const nextId =
                                      current[detail.detailId] === history.notificationId
                                        ? ""
                                        : history.notificationId;
                                    return {
                                      ...current,
                                      [detail.detailId]: nextId,
                                    };
                                  });
                                  setExpandedSendBodyById((current) => ({
                                    ...current,
                                    [history.notificationId]: false,
                                  }));
                                  if (!selected) loadSendDetail(history.notificationId);
                                }}
                                className={`flex min-h-12 w-full items-center gap-3 border px-4 py-2 text-left transition ${
                                  selected
                                    ? "border-[#3F7251] bg-[#F4FAF6]"
                                    : "border-[#E1E6ED] bg-white hover:border-[#C7DBCC] hover:bg-[#FAFCFA]"
                                }`}
                              >
                                <span className="text-[13px] text-[#6B7785]">#{sendOrder}</span>
                                <span className="min-w-0 flex-1 truncate text-[14px] text-[#172033]" style={{ fontWeight: 760 }}>
                                  {history.date || "-"} · {history.guardianName}
                                </span>
                                <span className={`hidden border px-2 py-1 text-[12px] sm:inline-flex ${sendMeta.className}`}>
                                  {sendMeta.label}
                                </span>
                                {selected ? (
                                  <ChevronDown className="h-4 w-4 shrink-0 text-[#6B7785]" />
                                ) : (
                                  <ChevronRight className="h-4 w-4 shrink-0 text-[#6B7785]" />
                                )}
                              </button>
                              {selected ? (
                                <div className="border-x border-b border-[#E1E6ED] bg-white p-4">
                                  {history.failReason ? (
                                    <p className="mb-3 border border-[#E8C1C1] bg-[#FFF5F5] px-3 py-2 text-[13px] text-[#B94242]">
                                      {history.failReason}
                                    </p>
                                  ) : null}
                                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                    <div className="min-w-0">
                                      <p className="text-[13px] text-[#6B7785]">보호자 화면 확인</p>
                                      <p className="mt-1 text-[16px] leading-snug text-[#172033]" style={{ fontWeight: 800 }}>
                                        알림톡 상세페이지 미리보기
                                      </p>
                                      <p className="mt-1 text-[13px] leading-relaxed text-[#6B7785]">
                                        {history.date} · {history.guardianName}에게 보낸 내용 기준입니다.
                                      </p>
                                    </div>
                                    {selectedResident && !isHistoryDetail ? (
                                      <a
                                        href={getGuardianPreviewHref(
                                          selectedResident.residentId,
                                          detail.detailId,
                                        )}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex h-10 shrink-0 items-center justify-center gap-2 border border-[#263247] bg-[#263247] px-3 text-[13px] text-white transition hover:bg-[#172033]"
                                        style={{ fontWeight: 760 }}
                                      >
                                        <ExternalLink className="h-4 w-4" />
                                        새 창으로 보기
                                      </a>
                                    ) : null}
                                  </div>

                                  <div className="mt-4 grid gap-3 md:grid-cols-3">
                                    <div className="border border-[#E1E6ED] bg-[#FAFBFD] p-4">
                                      <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                                        <HeartPulse className="h-4 w-4" />
                                        건강·간호
                                      </div>
                                      <p className="mt-2 text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                                        {healthPreviewText}
                                      </p>
                                    </div>
                                    <div className="border border-[#E1E6ED] bg-[#FAFBFD] p-4">
                                      <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                                        <Activity className="h-4 w-4" />
                                        식사·신체활동
                                      </div>
                                      <p className="mt-2 text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                                        {activityPreviewText}
                                      </p>
                                    </div>
                                    <div className="border border-[#E1E6ED] bg-[#FAFBFD] p-4">
                                      <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                                        <ClipboardList className="h-4 w-4" />
                                        프로그램
                                      </div>
                                      <p className="mt-2 text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                                        {programPreviewText}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="mt-4 border border-[#E1E6ED] bg-[#FAFBFD]">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedSendBodyById((current) => ({
                                          ...current,
                                          [history.notificationId]: !current[history.notificationId],
                                        }))
                                      }
                                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                                    >
                                      <span>
                                        <span className="block text-[13px] text-[#6B7785]">
                                          알림톡 발송 당시 저장된 본문입니다.
                                        </span>
                                        <span className="mt-0.5 block text-[12px] text-[#8A96A6]">
                                          필요할 때만 열어서 확인합니다.
                                        </span>
                                      </span>
                                      {expandedSendBodyById[history.notificationId] ? (
                                        <ChevronDown className="h-4 w-4 shrink-0 text-[#6B7785]" />
                                      ) : (
                                        <ChevronRight className="h-4 w-4 shrink-0 text-[#6B7785]" />
                                      )}
                                    </button>
                                    {expandedSendBodyById[history.notificationId] ? (
                                      <div className="border-t border-[#E1E6ED] p-4">
                                        {sendPreviewLoading ? (
                                          <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            발송 내용 불러오는 중
                                          </div>
                                        ) : selectedSendState?.error ? (
                                          <p className="text-[13px] text-[#B94242]">
                                            {selectedSendState.error}
                                          </p>
                                        ) : selectedSendState?.detail ? (
                                          <p className="whitespace-pre-wrap break-words border border-[#D8DEE8] bg-white p-3 text-[14px] leading-relaxed text-[#303A49]">
                                            {getSentSnapshotText(selectedSendState.detail)}
                                          </p>
                                        ) : (
                                          <p className="text-[13px] text-[#6B7785]">
                                            발송 이력을 열면 당시 보낸 내용이 표시됩니다.
                                          </p>
                                        )}
                                      </div>
                                    ) : null}
                                  </div>
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="mt-3 border border-[#E1E6ED] bg-[#FAFBFD] px-3 py-2 text-[13px] text-[#6B7785]">
                        발송 내역 표에 저장된 이력이 아직 이 상세기록과 연결되지 않았습니다.
                      </p>
                    )}

                  </div>
                  <div className="mt-5 border border-[#E1E6ED] bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-[13px] text-[#6B7785]">
                        <ImageIcon className="h-4 w-4" />
                        사진 {state ? `${state.photos.length}/${state.totalPhotos}` : "0/0"}
                      </div>
                      {state?.photosError ? (
                        <span className="text-[13px] text-[#B85C38]">{state.photosError}</span>
                      ) : null}
                    </div>

                    {state?.photos.length ? (
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                        {state.photos.map((photo) => (
                          <button
                            key={photo.photoId}
                            type="button"
                            onClick={() => selectedResident && openPhoto(selectedResident.residentId, detail.detailId, photo.photoId)}
                            disabled={openingPhotoId === photo.photoId}
                            className="block aspect-[4/3] overflow-hidden border border-[#E1E6ED] bg-[#F4F6F8] disabled:cursor-wait disabled:opacity-70"
                          >
                            <img
                              src={photo.thumbnailUrl ?? ""}
                              alt=""
                              className="h-full w-full object-cover"
                              loading="eager"
                              decoding="async"
                            />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-[14px] text-[#6B7785]">
                        {state?.isLoading ? "사진을 불러오는 중입니다." : "등록된 사진이 없습니다."}
                      </p>
                    )}

                    {state?.photoHasNext && selectedResident ? (
                      <button
                        type="button"
                        onClick={() => loadMorePhotos(selectedResident.residentId, detail.detailId)}
                        disabled={state.isLoadingPhotos}
                        className="mt-3 inline-flex h-9 items-center gap-2 border border-[#C8D4E1] bg-white px-3 text-[13px] text-[#263247] transition hover:border-[#263247] hover:bg-[#F3F6F9] disabled:cursor-not-allowed disabled:opacity-50"
                        style={{ fontWeight: 720 }}
                      >
                        {state.isLoadingPhotos ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                        더 보기
                      </button>
                    ) : null}
                  </div>
                </article>
              ) : null}
            </div>
          );
        })}
        {selectedResident && selectedResident.details.length === 0 ? (
          <div className="border border-[#E1E6ED] bg-[#FAFBFD] px-5 py-10 text-center">
            <p className="text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
              아직 승인된 상세 기록이 없습니다.
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-[#6B7785]">
              알림톡 업로드와 AI 정제가 완료되면 이곳에 상세기록이 표시됩니다.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
