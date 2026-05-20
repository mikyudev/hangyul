import { useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from "react";
import { getCareRecordsSseUrl } from "../../lib/records-api";
import type { WorkflowStage } from "./workflow-cache";

type UseWorkflowCareRecordSseArgs = {
  fetchDraftsAndSetRows: () => void | Promise<void>;
  setActiveCareRecordUploadId: Dispatch<SetStateAction<number | null>>;
  setProgress: Dispatch<SetStateAction<number>>;
  setStage: Dispatch<SetStateAction<WorkflowStage>>;
  setUploadError: Dispatch<SetStateAction<string | null>>;
};

export function useWorkflowCareRecordSse({
  fetchDraftsAndSetRows,
  setActiveCareRecordUploadId,
  setProgress,
  setStage,
  setUploadError,
}: UseWorkflowCareRecordSseArgs) {
  const sseRef = useRef<EventSource | null>(null);
  const fetchDraftsRef = useRef(fetchDraftsAndSetRows);

  useEffect(() => {
    fetchDraftsRef.current = fetchDraftsAndSetRows;
  }, [fetchDraftsAndSetRows]);

  const closeCareRecordSse = useCallback(() => {
    if (!sseRef.current) return;
    sseRef.current.close();
    sseRef.current = null;
  }, []);

  useEffect(() => closeCareRecordSse, [closeCareRecordSse]);

  const subscribeToSse = useCallback(
    (uploadId: number) => {
      closeCareRecordSse();
      setActiveCareRecordUploadId(uploadId);
      const sse = new EventSource(getCareRecordsSseUrl(uploadId), { withCredentials: true });
      sseRef.current = sse;

      sse.addEventListener("UPLOAD_ACCEPTED", () => {
        setProgress((p) => Math.max(p, 22));
      });

      sse.addEventListener("REFINE_REQUEST_PUBLISHED", (event) => {
        try {
          const data = JSON.parse(event.data) as { expectedCount?: number };
          if (typeof data.expectedCount === "number" && data.expectedCount > 0) {
            setProgress((p) => Math.max(p, 74));
          }
        } catch {
          // non-JSON 이벤트는 진행률 계산에서 제외한다.
        }
      });

      sse.addEventListener("REFINE_ITEM_PROCESSED", (event) => {
        try {
          const data = JSON.parse(event.data) as { processedCount?: number; expectedCount?: number };
          const processed = data.processedCount ?? 0;
          const expected = data.expectedCount ?? 0;
          if (expected > 0) {
            const ratio = Math.min(1, processed / expected);
            setProgress(Math.min(99, Math.round(74 + ratio * 25)));
          }
        } catch {
          // non-JSON 이벤트는 진행률 계산에서 제외한다.
        }
      });

      sse.addEventListener("REFINE_COMPLETED", () => {
        sse.close();
        sseRef.current = null;
        setProgress(100);
        void fetchDraftsRef.current();
      });

      sse.addEventListener("UPLOAD_FAILED", (event) => {
        sse.close();
        sseRef.current = null;
        let detail = "업로드 처리 중 오류가 발생했습니다.";
        try {
          const data = JSON.parse(event.data) as { detail?: string };
          if (data.detail) detail = data.detail;
        } catch {
          // ignore
        }
        setUploadError(detail);
        setStage("idle");
      });

      sse.onerror = () => {
        sse.close();
        sseRef.current = null;
        window.setTimeout(() => {
          void fetchDraftsRef.current();
        }, 3000);
      };
    },
    [closeCareRecordSse, setActiveCareRecordUploadId, setProgress, setStage, setUploadError],
  );

  return {
    closeCareRecordSse,
    subscribeToSse,
  };
}
