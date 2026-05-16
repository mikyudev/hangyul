import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from "react";
import {
  formatScheduledAtLabel,
  formatScheduledSendLabel,
  getScheduledSendOffsetDateTime,
  getScheduledSendSettings,
  isScheduledSendInPast,
  normalizeScheduledSendSettings,
  saveScheduledReservationSummary,
  saveScheduledSendSettings,
  type ScheduledSendSettings,
} from "../../lib/notification-settings";
import { ApiError } from "../../lib/api-client";
import { sendNotifs } from "../../lib/notif-api";
import { approveDecision, approveDrafts } from "../../lib/records-api";
import type { WorkflowStage } from "./workflow-cache";
import type { SendMode, UploadRow } from "./workflow-row-utils";
import type { WorkflowSentSummary } from "./workflow-page-shell";

type UseWorkflowSendFlowArgs = {
  rows: UploadRow[];
  selectedCount: number;
  setRows: Dispatch<SetStateAction<UploadRow[]>>;
  setStage: Dispatch<SetStateAction<WorkflowStage>>;
  setUploadError: Dispatch<SetStateAction<string | null>>;
};

export function useWorkflowSendFlow({
  rows,
  selectedCount,
  setRows,
  setStage,
  setUploadError,
}: UseWorkflowSendFlowArgs) {
  const sendInFlightRef = useRef(false);
  const [scheduleSettings, setScheduleSettings] = useState(() => getScheduledSendSettings());
  const [confirmMode, setConfirmMode] = useState<SendMode | null>(null);
  const [confirmScheduleError, setConfirmScheduleError] = useState<string | null>(null);
  const [sendingNotifs, setSendingNotifs] = useState(false);
  const [sentSummary, setSentSummary] = useState<WorkflowSentSummary | null>(null);

  const updateScheduleSettings = useCallback((next: ScheduledSendSettings) => {
    const normalized = normalizeScheduledSendSettings(next);
    setScheduleSettings(normalized);
    saveScheduledSendSettings(normalized);
    setConfirmScheduleError(null);
  }, []);

  const resetSendFlow = useCallback(() => {
    sendInFlightRef.current = false;
    setConfirmMode(null);
    setConfirmScheduleError(null);
    setSendingNotifs(false);
    setSentSummary(null);
  }, []);

  const handleOpenSendSelected = useCallback(
    (mode: SendMode) => {
      if (selectedCount === 0 || sendingNotifs) return;
      setConfirmScheduleError(null);
      setConfirmMode(mode);
    },
    [selectedCount, sendingNotifs],
  );

  const handleSend = useCallback(
    async (mode: SendMode) => {
      if (sendInFlightRef.current) return;
      const targetRows = rows.filter((row) => row.selected && row.status !== "오류");
      const draftIds = targetRows.map((row) => row.draftId).filter((id): id is number => Number.isFinite(id) && id > 0);

      if (draftIds.length === 0) {
        setUploadError("발송할 입소자를 선택해 주세요.");
        setConfirmMode(null);
        return;
      }

      const isScheduledSend = mode === "scheduled";
      const effectiveScheduleSettings = normalizeScheduledSendSettings({
        ...scheduleSettings,
        enabled: isScheduledSend,
      });

      if (isScheduledSend && isScheduledSendInPast(effectiveScheduleSettings)) {
        setConfirmScheduleError("현재 시간보다 이전 시간은 예약할 수 없습니다. 현재 이후의 날짜와 시간을 선택해 주세요.");
        return;
      }

      setUploadError(null);
      setConfirmScheduleError(null);
      sendInFlightRef.current = true;
      setSendingNotifs(true);
      let notifRequestStarted = false;
      try {
        const draftIdsToApprove = targetRows
          .filter((row) => row.approvalStatus !== "APPROVED" && row.approvalStatus !== "PUBLISHED")
          .map((row) => row.draftId);

        if (draftIdsToApprove.length > 0) {
          let approveResult = await approveDrafts(draftIdsToApprove);

          if (approveResult.requiresDecision && approveResult.pendingApprovalId != null) {
            approveResult = await approveDecision(approveResult.pendingApprovalId, "ACCEPT");
          }

          if (!approveResult.processed) {
            setUploadError("선택한 입소자 기록을 발송 가능한 상태로 처리하지 못했습니다. 다시 시도해 주세요.");
            setConfirmMode(null);
            return;
          }

          const approvedIds = new Set(approveResult.approvedDraftIds);
          setRows((current) =>
            current.map((row) =>
              approvedIds.has(row.draftId)
                ? {
                    ...row,
                    approvalStatus: "APPROVED",
                  }
                : row,
            ),
          );
        }

        notifRequestStarted = true;
        const notifResult = await sendNotifs(draftIds, {
          deliveryMode: isScheduledSend ? "SCHEDULED" : "IMMEDIATE",
          sendTime: isScheduledSend ? effectiveScheduleSettings.sendTime : undefined,
          scheduledAt: isScheduledSend ? getScheduledSendOffsetDateTime(effectiveScheduleSettings) : undefined,
        });
        setConfirmMode(null);
        if (isScheduledSend) {
          setScheduleSettings(effectiveScheduleSettings);
          saveScheduledSendSettings(effectiveScheduleSettings);
        }
        const successfulRecordIds = new Set(
          notifResult.perRecord
            .filter((record) => (isScheduledSend ? record.scheduled : record.dispatched) > 0)
            .map((record) => record.refinedRecordId),
        );
        const processedCount = isScheduledSend ? notifResult.scheduled : notifResult.dispatched;

        if (processedCount === 0) {
          if (notifResult.skipped > 0 && notifResult.failed === 0) {
            setUploadError(
              `${draftIds.length}명을 발송 시도했지만 모두 보호자 수신 동의가 없어 발송되지 않았습니다. ` +
                `[입소자 관리]에서 각 입소자의 보호자 수신 상태를 "수신 승인"으로 변경한 뒤 다시 시도해 주세요.`,
            );
          } else if (notifResult.failed > 0 && notifResult.skipped === 0) {
            setUploadError(
              `발송 ${notifResult.failed}건 모두 실패했습니다. 보호자 연락처 형식 또는 알림톡 발송 설정을 확인해 주세요.`,
            );
          } else if (notifResult.skipped > 0 && notifResult.failed > 0) {
            setUploadError(
              `발송 0건. 미동의 ${notifResult.skipped}건, 실패 ${notifResult.failed}건. 보호자 수신 동의 및 발송 설정을 확인해 주세요.`,
            );
          } else {
            setUploadError("발송 대상이 없습니다. 입소자/보호자 등록 상태를 확인해 주세요.");
          }
          setSentSummary(null);
          return;
        } else if (notifResult.failed > 0 || notifResult.skipped > 0) {
          const parts: string[] = [];
          if (notifResult.skipped > 0) parts.push(`미동의로 건너뜀 ${notifResult.skipped}건`);
          if (notifResult.failed > 0) parts.push(`실패 ${notifResult.failed}건`);
          setUploadError(
            `${isScheduledSend ? "예약" : "발송"} ${processedCount}건 성공 / ${parts.join(", ")}. 자세한 내역은 [발송 내역]에서 확인해 주세요.`,
          );
        }

        const scheduledAt = isScheduledSend
          ? notifResult.scheduledAt ?? getScheduledSendOffsetDateTime(effectiveScheduleSettings)
          : null;
        const scheduledAtLabel = isScheduledSend
          ? formatScheduledAtLabel(scheduledAt) ?? formatScheduledSendLabel(effectiveScheduleSettings)
          : null;

        if (isScheduledSend && scheduledAt && scheduledAtLabel) {
          saveScheduledReservationSummary({
            recipientCount: processedCount,
            scheduledAt,
            scheduledAtLabel,
          });
        }

        setSentSummary({
          totalSent: processedCount,
          skipped: notifResult.skipped,
          failed: notifResult.failed,
          scheduled: isScheduledSend,
          scheduledAtLabel,
        });
        setRows((current) =>
          current.map((row) =>
            successfulRecordIds.has(row.draftId)
              ? {
                  ...row,
                  approvalStatus: "PUBLISHED",
                }
              : row,
          ),
        );
        setStage("completed");
      } catch (err) {
        if (
          isScheduledSend &&
          notifRequestStarted &&
          err instanceof ApiError &&
          err.status === 409 &&
          /데이터 상태가 변경/.test(err.message)
        ) {
          setConfirmMode(null);
          setUploadError(null);
          setScheduleSettings(effectiveScheduleSettings);
          saveScheduledSendSettings(effectiveScheduleSettings);
          saveScheduledReservationSummary({
            recipientCount: draftIds.length,
            scheduledAt: getScheduledSendOffsetDateTime(effectiveScheduleSettings),
            scheduledAtLabel: formatScheduledSendLabel(effectiveScheduleSettings),
          });
          setSentSummary({
            totalSent: draftIds.length,
            skipped: 0,
            failed: 0,
            scheduled: true,
            scheduledAtLabel: formatScheduledSendLabel(effectiveScheduleSettings),
          });
          setRows((current) =>
            current.map((row) =>
              draftIds.includes(row.draftId)
                ? {
                    ...row,
                    approvalStatus: "PUBLISHED",
                  }
                : row,
            ),
          );
          setStage("completed");
          return;
        }
        const msg = err instanceof Error ? err.message : "알림톡 발송 중 오류가 발생했습니다.";
        setUploadError(msg);
        setConfirmMode(null);
      } finally {
        sendInFlightRef.current = false;
        setSendingNotifs(false);
      }
    },
    [rows, scheduleSettings, setRows, setStage, setUploadError],
  );

  return {
    scheduleSettings,
    confirmMode,
    confirmScheduleError,
    sendingNotifs,
    sentSummary,
    updateScheduleSettings,
    resetSendFlow,
    setConfirmMode,
    handleOpenSendSelected,
    handleSend,
  };
}
