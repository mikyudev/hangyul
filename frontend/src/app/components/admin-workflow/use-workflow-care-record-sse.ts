import { useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from "react";
import { getCareRecordsSseUrl } from "../../lib/records-api";
import type { WorkflowStage } from "./workflow-cache";

export type CareRecordLoadingStep =
  | "uploading"
  | "received"
  | "refine-requested"
  | "refining"
  | "completed";

export type RefineCounts = {
  processed: number;
  expected: number;
};

const STEP_ORDER: CareRecordLoadingStep[] = [
  "uploading",
  "received",
  "refine-requested",
  "refining",
  "completed",
];

const MIN_STEP_DWELL_MS = 2000;

const STEP_BASE_PROGRESS: Record<CareRecordLoadingStep, number> = {
  uploading: 10,
  received: 30,
  "refine-requested": 55,
  refining: 75,
  completed: 100,
};

const REFINING_PROGRESS_SPAN = 24; // 75 → 99 사이를 비율로 채운다.

type QueueItem = {
  step: CareRecordLoadingStep;
  onApplied?: () => void;
};

type UseWorkflowCareRecordSseArgs = {
  fetchDraftsAndSetRows: (restore?: { uploadId?: number | null; targetDate?: string | null }) => void | Promise<void>;
  setActiveCareRecordUploadId: Dispatch<SetStateAction<number | null>>;
  setProgress: Dispatch<SetStateAction<number>>;
  setStage: Dispatch<SetStateAction<WorkflowStage>>;
  setUploadError: Dispatch<SetStateAction<string | null>>;
  setLoadingStep: Dispatch<SetStateAction<CareRecordLoadingStep>>;
  setRefineCounts: Dispatch<SetStateAction<RefineCounts>>;
};

export function useWorkflowCareRecordSse({
  fetchDraftsAndSetRows,
  setActiveCareRecordUploadId,
  setProgress,
  setStage,
  setUploadError,
  setLoadingStep,
  setRefineCounts,
}: UseWorkflowCareRecordSseArgs) {
  const sseRef = useRef<EventSource | null>(null);
  const fetchDraftsRef = useRef(fetchDraftsAndSetRows);

  const currentStepRef = useRef<CareRecordLoadingStep>("uploading");
  const stepEnterAtRef = useRef<number>(Date.now());
  const queueRef = useRef<QueueItem[]>([]);
  const dwellTimeoutRef = useRef<number | null>(null);
  const refiningRatioRef = useRef<number>(0);

  const computeStepProgress = useCallback((step: CareRecordLoadingStep) => {
    if (step === "refining") {
      const ratio = Math.max(0, Math.min(1, refiningRatioRef.current));
      return Math.min(99, Math.round(STEP_BASE_PROGRESS.refining + ratio * REFINING_PROGRESS_SPAN));
    }
    return STEP_BASE_PROGRESS[step];
  }, []);

  useEffect(() => {
    fetchDraftsRef.current = fetchDraftsAndSetRows;
  }, [fetchDraftsAndSetRows]);

  const clearDwellTimer = useCallback(() => {
    if (dwellTimeoutRef.current != null) {
      window.clearTimeout(dwellTimeoutRef.current);
      dwellTimeoutRef.current = null;
    }
  }, []);

  const resetStepState = useCallback(() => {
    clearDwellTimer();
    queueRef.current = [];
    currentStepRef.current = "uploading";
    stepEnterAtRef.current = Date.now();
    refiningRatioRef.current = 0;
  }, [clearDwellTimer]);

  const processQueue = useCallback(() => {
    if (dwellTimeoutRef.current != null) return; // 대기 중이면 보류
    if (queueRef.current.length === 0) return;

    const elapsed = Date.now() - stepEnterAtRef.current;
    const remaining = MIN_STEP_DWELL_MS - elapsed;

    const fire = () => {
      dwellTimeoutRef.current = null;
      const item = queueRef.current.shift();
      if (!item) return;
      currentStepRef.current = item.step;
      stepEnterAtRef.current = Date.now();
      setLoadingStep(item.step);
      setProgress(computeStepProgress(item.step));
      item.onApplied?.();
      // 다음 단계가 이미 큐에 있어도 최소 2초는 보여준다.
      dwellTimeoutRef.current = window.setTimeout(() => {
        dwellTimeoutRef.current = null;
        processQueue();
      }, MIN_STEP_DWELL_MS);
    };

    if (remaining <= 0) {
      fire();
    } else {
      dwellTimeoutRef.current = window.setTimeout(fire, remaining);
    }
  }, [computeStepProgress, setLoadingStep, setProgress]);

  const requestStep = useCallback(
    (next: CareRecordLoadingStep, onApplied?: () => void) => {
      const nextIdx = STEP_ORDER.indexOf(next);
      const lastQueuedStep =
        queueRef.current.length > 0
          ? queueRef.current[queueRef.current.length - 1].step
          : currentStepRef.current;
      const lastIdx = STEP_ORDER.indexOf(lastQueuedStep);
      if (nextIdx <= lastIdx) return;

      // 중간 단계가 건너뛰어졌다면 모두 큐에 넣어 순차 표시한다.
      for (let i = lastIdx + 1; i < nextIdx; i++) {
        queueRef.current.push({ step: STEP_ORDER[i] });
      }
      queueRef.current.push({ step: next, onApplied });
      processQueue();
    },
    [processQueue],
  );

  const closeCareRecordSse = useCallback(() => {
    clearDwellTimer();
    queueRef.current = [];
    if (!sseRef.current) return;
    sseRef.current.close();
    sseRef.current = null;
  }, [clearDwellTimer]);

  useEffect(() => closeCareRecordSse, [closeCareRecordSse]);

  const subscribeToSse = useCallback(
    (uploadId: number) => {
      closeCareRecordSse();
      setActiveCareRecordUploadId(uploadId);
      setLoadingStep("uploading");
      setRefineCounts({ processed: 0, expected: 0 });
      resetStepState();
      setProgress(STEP_BASE_PROGRESS.uploading);
      const sse = new EventSource(getCareRecordsSseUrl(uploadId), { withCredentials: true });
      sseRef.current = sse;

      sse.addEventListener("UPLOAD_ACCEPTED", () => {
        requestStep("received");
      });

      sse.addEventListener("REFINE_REQUEST_PUBLISHED", (event) => {
        try {
          const data = JSON.parse(event.data) as { expectedCount?: number };
          if (typeof data.expectedCount === "number" && data.expectedCount > 0) {
            setRefineCounts((prev) => ({ processed: prev.processed, expected: data.expectedCount ?? prev.expected }));
          }
        } catch {
          // non-JSON 이벤트는 진행률 계산에서 제외한다.
        }
        requestStep("refine-requested");
      });

      sse.addEventListener("REFINE_ITEM_PROCESSED", (event) => {
        try {
          const data = JSON.parse(event.data) as { processedCount?: number; expectedCount?: number };
          const processed = data.processedCount ?? 0;
          const expected = data.expectedCount ?? 0;
          if (expected > 0) {
            const ratio = Math.min(1, processed / expected);
            refiningRatioRef.current = ratio;
            setRefineCounts({ processed, expected });
            // 현재 표시 중인 단계가 refining일 때만 진행률을 미세 업데이트한다.
            if (currentStepRef.current === "refining") {
              setProgress(computeStepProgress("refining"));
            }
          }
        } catch {
          // non-JSON 이벤트는 진행률 계산에서 제외한다.
        }
        requestStep("refining");
      });

      sse.addEventListener("REFINE_COMPLETED", () => {
        sse.close();
        sseRef.current = null;
        refiningRatioRef.current = 1;
        requestStep("completed", () => {
          // 완료 단계도 최소 2초간 사용자에게 보여준 뒤 검수 화면으로 전환한다.
          window.setTimeout(() => {
            void fetchDraftsRef.current({ uploadId });
          }, MIN_STEP_DWELL_MS);
        });
      });

      sse.addEventListener("UPLOAD_FAILED", (event) => {
        sse.close();
        sseRef.current = null;
        resetStepState();
        let detail = "업로드 처리 중 오류가 발생했습니다.";
        try {
          const data = JSON.parse(event.data) as { detail?: string };
          if (data.detail) detail = data.detail;
        } catch {
          // ignore
        }
        setUploadError(detail);
        setStage("idle");
        setLoadingStep("uploading");
        setRefineCounts({ processed: 0, expected: 0 });
      });

      sse.onerror = () => {
        sse.close();
        sseRef.current = null;
        window.setTimeout(() => {
          void fetchDraftsRef.current({ uploadId });
        }, 3000);
      };
    },
    [
      closeCareRecordSse,
      computeStepProgress,
      requestStep,
      resetStepState,
      setActiveCareRecordUploadId,
      setLoadingStep,
      setProgress,
      setRefineCounts,
      setStage,
      setUploadError,
    ],
  );

  return {
    closeCareRecordSse,
    subscribeToSse,
  };
}
