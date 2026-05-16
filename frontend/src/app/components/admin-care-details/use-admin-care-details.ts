import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getResidentCareDetail,
  listResidentCareDetailPhotos,
  listResidentCareDetails,
  listResidents,
} from "../../lib/management-api";
import {
  getNotifItemDetail,
  listNotifUploadItems,
  listNotifUploads,
  type NotifUploadSummary,
} from "../../lib/notif-history-api";
import {
  DETAIL_LIST_CONCURRENCY,
  PHOTOS_PER_PAGE,
  RESIDENTS_PER_PAGE,
  type StatusFilterValue,
} from "./constants";
import type {
  DetailLoadState,
  DetailSendHistory,
  ResidentCareDetail,
  SendDetailState,
} from "./types";
import {
  formatDate,
  formatDateTime,
  getRecordKey,
  getSendHistoryRecordKey,
  isAbortError,
  isResidentCareDetail,
  mapWithConcurrency,
  mergeCareDetailRecords,
  normalizeResidentName,
  parseIsoTime,
  parsePositiveId,
  sortCareDetailRecords,
  toResidentCareDetail,
} from "./utils";

export function useAdminCareDetails() {
  const [residents, setResidents] = useState<ResidentCareDetail[]>([]);
  const [detailStates, setDetailStates] = useState<Record<string, DetailLoadState>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedResidentId, setSelectedResidentId] = useState("");
  const [activeDetailId, setActiveDetailId] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("all");
  const [sendHistoryByDetailId, setSendHistoryByDetailId] = useState<Record<string, DetailSendHistory[]>>({});
  const [sendHistoryByRecordKey, setSendHistoryByRecordKey] = useState<Record<string, DetailSendHistory[]>>({});
  const [historyResidentsById, setHistoryResidentsById] = useState<Record<string, ResidentCareDetail>>({});
  const [expandedSendIdByDetailId, setExpandedSendIdByDetailId] = useState<Record<string, string>>({});
  const [expandedSendBodyById, setExpandedSendBodyById] = useState<Record<string, boolean>>({});
  const [sendDetailStates, setSendDetailStates] = useState<Record<string, SendDetailState>>({});
  const [isLoadingSendHistory, setIsLoadingSendHistory] = useState(false);
  const [sendHistoryError, setSendHistoryError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const requestControllersRef = useRef<Set<AbortController>>(new Set());
  const componentMountedRef = useRef(true);
  const sendHistoryUploadsRef = useRef<NotifUploadSummary[] | null>(null);
  const sendHistoryScannedRef = useRef(false);
  const sendHistoryScanInFlightRef = useRef(false);

  const createTrackedController = useCallback(() => {
    const controller = new AbortController();
    requestControllersRef.current.add(controller);
    return controller;
  }, []);

  const releaseTrackedController = useCallback((controller: AbortController) => {
    requestControllersRef.current.delete(controller);
  }, []);

  useEffect(() => {
    return () => {
      componentMountedRef.current = false;
      requestControllersRef.current.forEach((controller) => controller.abort());
      requestControllersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const controller = createTrackedController();

    void (async () => {
      setIsLoading(true);
      setLoadError("");

      try {
        const residentData = await listResidents(undefined, { signal: controller.signal });
        const rows = await mapWithConcurrency(
          residentData.residents,
          DETAIL_LIST_CONCURRENCY,
          async (resident) => {
            if (controller.signal.aborted) return null;
            try {
              const detailData = await listResidentCareDetails(
                resident.residentId,
                {},
                { signal: controller.signal },
              );
              return toResidentCareDetail(resident, detailData.details);
            } catch (error) {
              if (isAbortError(error)) return null;
              return null;
            }
          },
        );

        if (cancelled) return;

        const nextResidents = rows.filter(isResidentCareDetail);
        setResidents(nextResidents);
        setDetailStates({});
        setSelectedResidentId(nextResidents[0]?.residentId ?? "");
        setActiveDetailId("");
      } catch (error) {
        if (cancelled) return;
        if (isAbortError(error)) return;
        setResidents([]);
        setDetailStates({});
        setSelectedResidentId("");
        setActiveDetailId("");
        setLoadError("상세 기록 목록을 불러오지 못했습니다.");
      } finally {
        releaseTrackedController(controller);
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      releaseTrackedController(controller);
    };
  }, [createTrackedController, releaseTrackedController]);

  const loadSendHistories = useCallback(() => {
    if (sendHistoryScannedRef.current || sendHistoryScanInFlightRef.current) return;

    sendHistoryScanInFlightRef.current = true;
    setIsLoadingSendHistory(true);
    setSendHistoryError("");

    void (async () => {
      try {
        let uploads = sendHistoryUploadsRef.current;
        if (!uploads) {
          const uploadData = await listNotifUploads();
          uploads = uploadData.uploads;
          sendHistoryUploadsRef.current = uploads;
        }

        const itemResults = await mapWithConcurrency(
          uploads,
          DETAIL_LIST_CONCURRENCY,
          async (upload) => {
            try {
              const itemData = await listNotifUploadItems(upload.uploadId);
              return itemData.items.map((item) => ({ item, uploadId: upload.uploadId }));
            } catch {
              return [];
            }
          },
        );

        if (!componentMountedRef.current) return;

        const nextHistory: Record<string, DetailSendHistory[]> = {};
        const nextHistoryByRecordKey: Record<string, DetailSendHistory[]> = {};
        const nextHistoryResidentsById: Record<string, ResidentCareDetail> = {};
        for (const result of itemResults) {
          for (const { item, uploadId } of result) {
            const detailId = String(item.refinedRecordId);
            const residentId = String(item.residentId);
            const sentAt = item.sentAt ?? item.createdAt;
            const history: DetailSendHistory = {
              notificationId: String(item.notificationId),
              uploadId: String(uploadId),
              date: formatDateTime(sentAt),
              sortAt: parseIsoTime(sentAt),
              guardianName: item.guardianName,
              status: item.status,
              templateCode: item.templateCode || "템플릿 미정",
              failReason: item.failReason,
            };
            const histories = nextHistory[detailId] ?? [];
            histories.push(history);
            nextHistory[detailId] = histories;

            const recordKey = getSendHistoryRecordKey(item.residentId, item.targetDate);
            const recordHistories = nextHistoryByRecordKey[recordKey] ?? [];
            recordHistories.push(history);
            nextHistoryByRecordKey[recordKey] = recordHistories;

            const historyResident = nextHistoryResidentsById[residentId] ?? {
              residentId,
              name: item.residentName?.trim() || `입소자 ${residentId}`,
              room: "발송 이력",
              latestSent: "-",
              details: [],
            };
            historyResident.details = mergeCareDetailRecords(historyResident.details, [
              {
                detailId,
                recordDate: formatDate(item.targetDate),
                updatedAt: sentAt,
                status: "ready",
                source: "history",
              },
            ]);
            historyResident.latestSent = historyResident.details[0]?.recordDate ?? "-";
            nextHistoryResidentsById[residentId] = historyResident;
          }
        }

        for (const histories of Object.values(nextHistory)) {
          histories.sort((a, b) => b.sortAt - a.sortAt || Number(b.notificationId) - Number(a.notificationId));
        }
        for (const histories of Object.values(nextHistoryByRecordKey)) {
          histories.sort((a, b) => b.sortAt - a.sortAt || Number(b.notificationId) - Number(a.notificationId));
        }

        sendHistoryScannedRef.current = true;
        setSendHistoryByDetailId(nextHistory);
        setSendHistoryByRecordKey(nextHistoryByRecordKey);
        setHistoryResidentsById(nextHistoryResidentsById);
      } catch {
        if (componentMountedRef.current) {
          setSendHistoryByDetailId({});
          setSendHistoryByRecordKey({});
          setHistoryResidentsById({});
          setSendHistoryError("발송 이력을 불러오지 못했습니다.");
        }
      } finally {
        sendHistoryScanInFlightRef.current = false;
        if (componentMountedRef.current) setIsLoadingSendHistory(false);
      }
    })();
  }, []);

  const loadSendDetail = useCallback((notificationIdValue: string) => {
    const notificationId = parsePositiveId(notificationIdValue);
    if (!notificationId) return;

    const existing = sendDetailStates[notificationIdValue];
    if (existing?.detail || existing?.isLoading) return;

    setSendDetailStates((current) => ({
      ...current,
      [notificationIdValue]: {
        isLoading: true,
        error: null,
      },
    }));

    void getNotifItemDetail(notificationId)
      .then((detail) => {
        setSendDetailStates((current) => ({
          ...current,
          [notificationIdValue]: {
            isLoading: false,
            error: null,
            detail,
          },
        }));
      })
      .catch(() => {
        setSendDetailStates((current) => ({
          ...current,
          [notificationIdValue]: {
            isLoading: false,
            error: "발송 당시 내용을 불러오지 못했습니다.",
          },
        }));
      });
  }, [sendDetailStates]);

  const residentsWithHistory = useMemo(() => {
    const nextResidents = residents.map((resident) => ({
      ...resident,
      details: [...resident.details],
    }));
    const byId = new Map(nextResidents.map((resident) => [resident.residentId, resident]));
    const byName = new Map(
      nextResidents.map((resident) => [normalizeResidentName(resident.name), resident]),
    );

    for (const historyResident of Object.values(historyResidentsById)) {
      const target =
        byId.get(historyResident.residentId) ??
        byName.get(normalizeResidentName(historyResident.name));

      if (!target) {
        const historyOnlyResident = {
          ...historyResident,
          details: sortCareDetailRecords(historyResident.details),
        };
        nextResidents.push(historyOnlyResident);
        byId.set(historyOnlyResident.residentId, historyOnlyResident);
        byName.set(normalizeResidentName(historyOnlyResident.name), historyOnlyResident);
        continue;
      }

      target.details = mergeCareDetailRecords(target.details, historyResident.details);
      target.latestSent = target.details[0]?.recordDate ?? target.latestSent;
    }

    return nextResidents;
  }, [historyResidentsById, residents]);

  const filteredResidents = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return residentsWithHistory.filter((resident) => {
      const latest = resident.details[0];
      const matchesSearch =
        !normalized ||
        [resident.name, resident.room, resident.latestSent, latest?.detailId ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(normalized);
      const matchesStatus = statusFilter === "all" || latest?.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [query, residentsWithHistory, statusFilter]);

  const selectedResident = useMemo(
    () =>
      filteredResidents.find((resident) => resident.residentId === selectedResidentId) ??
      filteredResidents[0] ??
      null,
    [filteredResidents, selectedResidentId],
  );

  const pageCount = Math.max(1, Math.ceil(filteredResidents.length / RESIDENTS_PER_PAGE));
  const paginatedResidents = useMemo(() => {
    const startIndex = (currentPage - 1) * RESIDENTS_PER_PAGE;
    return filteredResidents.slice(startIndex, startIndex + RESIDENTS_PER_PAGE);
  }, [currentPage, filteredResidents]);
  const pageNumbers = useMemo(() => {
    const maxVisiblePages = 5;
    const startPage = Math.max(
      1,
      Math.min(currentPage - Math.floor(maxVisiblePages / 2), pageCount - maxVisiblePages + 1),
    );
    const endPage = Math.min(pageCount, startPage + maxVisiblePages - 1);

    return Array.from({ length: endPage - startPage + 1 }, (_, index) => startPage + index);
  }, [currentPage, pageCount]);
  const firstVisibleIndex =
    filteredResidents.length === 0 ? 0 : (currentPage - 1) * RESIDENTS_PER_PAGE + 1;
  const lastVisibleIndex = Math.min(currentPage * RESIDENTS_PER_PAGE, filteredResidents.length);
  const totalDetails = residentsWithHistory.reduce((sum, resident) => sum + resident.details.length, 0);
  const readyCount = totalDetails;

  const loadDetail = useCallback(
    (residentIdValue: string, detailIdValue: string) => {
      const key = getRecordKey(residentIdValue, detailIdValue);
      const existing = detailStates[key];
      if (existing?.detail || existing?.isLoading) return;

      const residentId = parsePositiveId(residentIdValue);
      const detailId = parsePositiveId(detailIdValue);

      if (!residentId || !detailId) {
        setDetailStates((current) => ({
          ...current,
          [key]: {
            isLoading: false,
            error: "상세 기록 ID가 올바르지 않습니다.",
            photos: [],
            photoPage: 0,
            photoTotalPages: 0,
            photoHasNext: false,
            totalPhotos: 0,
            isLoadingPhotos: false,
            photosError: null,
          },
        }));
        return;
      }

      setDetailStates((current) => ({
        ...current,
        [key]: {
          isLoading: true,
          error: null,
          photos: [],
          photoPage: 0,
          photoTotalPages: 0,
          photoHasNext: false,
          totalPhotos: 0,
          isLoadingPhotos: false,
          photosError: null,
        },
      }));

      const controller = createTrackedController();
      void (async () => {
        try {
          const [detail, photoPage] = await Promise.all([
            getResidentCareDetail(residentId, detailId, { signal: controller.signal }),
            listResidentCareDetailPhotos(residentId, detailId, 0, PHOTOS_PER_PAGE, {
              signal: controller.signal,
            }),
          ]);

          if (controller.signal.aborted) return;
          setDetailStates((current) => ({
            ...current,
            [key]: {
              isLoading: false,
              error: null,
              detail,
              photos: photoPage.photos,
              photoPage: photoPage.page,
              photoTotalPages: photoPage.totalPages,
              photoHasNext: photoPage.hasNext,
              totalPhotos: photoPage.totalElements,
              isLoadingPhotos: false,
              photosError: null,
            },
          }));
        } catch (error) {
          if (isAbortError(error)) return;
          setDetailStates((current) => ({
            ...current,
            [key]: {
              isLoading: false,
              error: "상세 기록을 불러오지 못했습니다.",
              photos: [],
              photoPage: 0,
              photoTotalPages: 0,
              photoHasNext: false,
              totalPhotos: 0,
              isLoadingPhotos: false,
              photosError: null,
            },
          }));
        } finally {
          releaseTrackedController(controller);
        }
      })();
    },
    [createTrackedController, detailStates, releaseTrackedController],
  );

  const loadMorePhotos = useCallback(
    (residentIdValue: string, detailIdValue: string) => {
      const key = getRecordKey(residentIdValue, detailIdValue);
      const existing = detailStates[key];
      if (!existing || existing.isLoadingPhotos || !existing.photoHasNext) return;

      const residentId = parsePositiveId(residentIdValue);
      const detailId = parsePositiveId(detailIdValue);
      if (!residentId || !detailId) return;

      const nextPage = existing.photoPage + 1;
      setDetailStates((current) => ({
        ...current,
        [key]: {
          ...existing,
          isLoadingPhotos: true,
          photosError: null,
        },
      }));

      const controller = createTrackedController();
      void (async () => {
        try {
          const photoPage = await listResidentCareDetailPhotos(
            residentId,
            detailId,
            nextPage,
            PHOTOS_PER_PAGE,
            { signal: controller.signal },
          );
          if (controller.signal.aborted) return;
          setDetailStates((current) => {
            const currentState = current[key] ?? existing;
            return {
              ...current,
              [key]: {
                ...currentState,
                photos: [...currentState.photos, ...photoPage.photos],
                photoPage: photoPage.page,
                photoTotalPages: photoPage.totalPages,
                photoHasNext: photoPage.hasNext,
                totalPhotos: photoPage.totalElements,
                isLoadingPhotos: false,
                photosError: null,
              },
            };
          });
        } catch (error) {
          if (isAbortError(error)) return;
          setDetailStates((current) => {
            const currentState = current[key] ?? existing;
            return {
              ...current,
              [key]: {
                ...currentState,
                isLoadingPhotos: false,
                photosError: "사진을 더 불러오지 못했습니다.",
              },
            };
          });
        } finally {
          releaseTrackedController(controller);
        }
      })();
    },
    [createTrackedController, detailStates, releaseTrackedController],
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [query, statusFilter]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, pageCount));
  }, [pageCount]);

  useEffect(() => {
    if (filteredResidents.length === 0) {
      setActiveDetailId("");
      return;
    }
    if (filteredResidents.some((resident) => resident.residentId === selectedResidentId)) return;

    const firstResident = filteredResidents[0];
    setSelectedResidentId(firstResident.residentId);
    setActiveDetailId("");
  }, [filteredResidents, selectedResidentId]);

  useEffect(() => {
    if (!selectedResident || !activeDetailId) return;
    const activeDetail = selectedResident.details.find((detail) => detail.detailId === activeDetailId);
    if (!activeDetail || activeDetail.source === "history") return;
    loadDetail(selectedResident.residentId, activeDetailId);
  }, [activeDetailId, loadDetail, selectedResident]);

  useEffect(() => {
    if (isLoading) return;
    loadSendHistories();
  }, [isLoading, loadSendHistories]);

  useEffect(() => {
    if (!activeDetailId) return;
    const selectedSendId = expandedSendIdByDetailId[activeDetailId];
    if (!selectedSendId) return;
    loadSendDetail(selectedSendId);
  }, [
    activeDetailId,
    expandedSendIdByDetailId,
    loadSendDetail,
  ]);

  return {
    residentsWithHistory,
    filteredResidents,
    paginatedResidents,
    selectedResident,
    query,
    setQuery,
    statusFilter,
    setStatusFilter,
    detailStates,
    expandedSendIdByDetailId,
    setExpandedSendIdByDetailId,
    expandedSendBodyById,
    setExpandedSendBodyById,
    sendDetailStates,
    sendHistoryByDetailId,
    sendHistoryByRecordKey,
    isLoading,
    loadError,
    isLoadingSendHistory,
    sendHistoryError,
    currentPage,
    setCurrentPage,
    pageCount,
    pageNumbers,
    firstVisibleIndex,
    lastVisibleIndex,
    totalDetails,
    readyCount,
    setSelectedResidentId,
    activeDetailId,
    setActiveDetailId,
    loadMorePhotos,
    loadSendDetail,
  };
}
