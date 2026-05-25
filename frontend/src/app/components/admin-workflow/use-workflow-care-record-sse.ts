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

const STEP_BASE_PROGRESS: Record<CareRecordLoadingStep, number> = {
  uploading: 10,
  received: 30,
  "refine-requested": 55,
  refining: 75,
  completed: 100,
};

const REFINING_PROGRESS_SPAN = 24; // 75 → 99 사이를 비율로 채운다.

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

  const resetStepState = useCallback(() => {
    currentStepRef.current = "uploading";
    refiningRatioRef.current = 0;
  }, []);

  const applyStep = useCallback(
    (step: CareRecordLoadingStep, onApplied?: () => void) => {
      currentStepRef.current = step;
      setLoadingStep(step);
      setProgress(computeStepProgress(step));
      onApplied?.();
    },
    [computeStepProgress, setLoadingStep, setProgress],
  );

  const requestStep = useCallback(
    (next: CareRecordLoadingStep, onApplied?: () => void) => {
      const nextIdx = STEP_ORDER.indexOf(next);
      const currentIdx = STEP_ORDER.indexOf(currentStepRef.current);
      if (nextIdx <= currentIdx) return;

      applyStep(next, onApplied);
    },
    [applyStep],
  );

  const closeCareRecordSse = useCallback(() => {
    if (!sseRef.current) return;
    sseRef.current.close();
    sseRef.current = null;
  }, []);

  useEffect(() => closeCareRecordSse, [closeCareRecordSse]);

  const subscribeToSse = useCallback(
    (uploadId: number, resume?: { step: CareRecordLoadingStep; refineCounts: RefineCounts }) => {
      closeCareRecordSse();
      setActiveCareRecordUploadId(uploadId);

      if (resume) {
        currentStepRef.current = resume.step;
        if (resume.step === "refining" && resume.refineCounts.expected > 0) {
          refiningRatioRef.current = Math.min(1, resume.refineCounts.processed / resume.refineCounts.expected);
        } else {
          refiningRatioRef.current = 0;
        }
        setLoadingStep(resume.step);
        setRefineCounts(resume.refineCounts);
        setProgress(computeStepProgress(resume.step));
      } else {
        setLoadingStep("uploading");
        setRefineCounts({ processed: 0, expected: 0 });
        resetStepState();
        setProgress(STEP_BASE_PROGRESS.uploading);
      }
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
        applyStep("completed");
        void fetchDraftsRef.current({ uploadId });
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
      applyStep,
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
