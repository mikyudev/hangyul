import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getCareDetailsSummary,
  getResidentCareDetail,
  getResidentCareDetailPhotoUrl,
  listResidentCareDetailPhotos,
} from "../../lib/management-api";
import { getNotifItemDetail } from "../../lib/notif-history-api";
import { PHOTOS_PER_PAGE, RESIDENTS_PER_PAGE, type StatusFilterValue } from "./constants";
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
  mergeCareDetailRecords,
  normalizeResidentName,
  parseIsoTime,
  parsePositiveId,
  sortCareDetailRecords,
} from "./utils";

const READY_STATUS = "ready" as const;

function preloadPhotoThumbnails(photos: Array<{ thumbnailUrl?: string | null }>) {
  if (typeof Image === "undefined") return;

  photos.forEach((photo) => {
    if (!photo.thumbnailUrl) return;
    const image = new Image();
    image.decoding = "async";
    image.src = photo.thumbnailUrl;
  });
}

function buildDetailLoadState(
  existing: DetailLoadState | undefined,
  overrides: Partial<DetailLoadState>,
): DetailLoadState {
  return {
    isLoading: existing?.isLoading ?? false,
    error: existing?.error ?? null,
    detail: existing?.detail,
    photos: existing?.photos ?? [],
    photoPage: existing?.photoPage ?? 0,
    photoTotalPages: existing?.photoTotalPages ?? 0,
    photoHasNext: existing?.photoHasNext ?? false,
    totalPhotos: existing?.totalPhotos ?? 0,
    isLoadingPhotos: existing?.isLoadingPhotos ?? false,
    photosError: existing?.photosError ?? null,
    ...overrides,
  };
}

function toResidentFromSummary(resident: {
  residentId: number;
  name: string;
  room: string | null;
  details: Array<{ detailId: number; recordDate: string; updatedAt: string | null }>;
}): ResidentCareDetail {
  const details = sortCareDetailRecords(
    resident.details.map((detail) => ({
      detailId: String(detail.detailId),
      recordDate: formatDate(detail.recordDate),
      updatedAt: detail.updatedAt,
      status: READY_STATUS,
      source: "management" as const,
    })),
  );

  return {
    residentId: String(resident.residentId),
    name: resident.name,
    room: resident.room?.trim() || "호실 미등록",
    latestSent: details[0]?.recordDate ?? "-",
    details,
  };
}

function buildSendHistoryMaps(
  sendHistories: Array<{
    notificationId: number;
    uploadId: number | null;
    refinedRecordId: number;
    residentId: number;
    residentName: string;
    guardianName: string;
    templateCode: string;
    targetDate: string | null;
    status: "QUEUED" | "SCHEDULED" | "SENT" | "FAILED";
    sentAt: string | null;
    createdAt: string;
    failReason: string | null;
  }>,
) {
  const nextHistoryByDetailId: Record<string, DetailSendHistory[]> = {};
  const nextHistoryByRecordKey: Record<string, DetailSendHistory[]> = {};
  const nextHistoryResidentsById: Record<string, ResidentCareDetail> = {};

  for (const item of sendHistories) {
    const detailId = String(item.refinedRecordId);
    const residentId = String(item.residentId);
    const sentAt = item.sentAt ?? item.createdAt;
    const history: DetailSendHistory = {
      notificationId: String(item.notificationId),
      uploadId: String(item.uploadId ?? ""),
      date: formatDateTime(sentAt),
      sortAt: parseIsoTime(sentAt),
      guardianName: item.guardianName,
      status: item.status === "SCHEDULED" ? "QUEUED" : item.status,
      templateCode: item.templateCode || "템플릿 미정",
      failReason: item.failReason,
    };

    const detailHistories = nextHistoryByDetailId[detailId] ?? [];
    detailHistories.push(history);
    nextHistoryByDetailId[detailId] = detailHistories;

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
        status: READY_STATUS,
        source: "history",
      },
    ]);
    historyResident.latestSent = historyResident.details[0]?.recordDate ?? "-";
    nextHistoryResidentsById[residentId] = historyResident;
  }

  for (const histories of Object.values(nextHistoryByDetailId)) {
    histories.sort((a, b) => b.sortAt - a.sortAt || Number(b.notificationId) - Number(a.notificationId));
  }
  for (const histories of Object.values(nextHistoryByRecordKey)) {
    histories.sort((a, b) => b.sortAt - a.sortAt || Number(b.notificationId) - Number(a.notificationId));
  }

  return {
    nextHistoryByDetailId,
    nextHistoryByRecordKey,
    nextHistoryResidentsById,
  };
}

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
  const photoPreloadKeysRef = useRef<Set<string>>(new Set());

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
      setSendHistoryError("");
      setIsLoadingSendHistory(true);

      try {
        const summary = await getCareDetailsSummary({ signal: controller.signal });
        if (cancelled || controller.signal.aborted) return;

        const nextResidents = summary.residents.map(toResidentFromSummary);
        const {
          nextHistoryByDetailId,
          nextHistoryByRecordKey,
          nextHistoryResidentsById,
        } = buildSendHistoryMaps(summary.sendHistories);

        setResidents(nextResidents);
        setDetailStates({});
        setSelectedResidentId(nextResidents[0]?.residentId ?? "");
        setActiveDetailId("");
        setSendHistoryByDetailId(nextHistoryByDetailId);
        setSendHistoryByRecordKey(nextHistoryByRecordKey);
        setHistoryResidentsById(nextHistoryResidentsById);
      } catch (error) {
        if (cancelled || isAbortError(error)) return;
        setResidents([]);
        setDetailStates({});
        setSelectedResidentId("");
        setActiveDetailId("");
        setSendHistoryByDetailId({});
        setSendHistoryByRecordKey({});
        setHistoryResidentsById({});
        setLoadError("상세 기록 목록을 불러오지 못했습니다.");
        setSendHistoryError("발송 이력을 불러오지 못했습니다.");
      } finally {
        releaseTrackedController(controller);
        if (!cancelled) {
          setIsLoading(false);
          setIsLoadingSendHistory(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      releaseTrackedController(controller);
    };
  }, [createTrackedController, releaseTrackedController]);

  const loadSendDetail = useCallback(
    (notificationIdValue: string) => {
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
              error: "발송 상세 내용을 불러오지 못했습니다.",
            },
          }));
        });
    },
    [sendDetailStates],
  );

  const residentsWithHistory = useMemo(() => {
    const nextResidents = residents.map((resident) => ({
      ...resident,
      details: [...resident.details],
    }));
    const byId = new Map(nextResidents.map((resident) => [resident.residentId, resident]));
    const byName = new Map(nextResidents.map((resident) => [normalizeResidentName(resident.name), resident]));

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
  const firstVisibleIndex = filteredResidents.length === 0 ? 0 : (currentPage - 1) * RESIDENTS_PER_PAGE + 1;
  const lastVisibleIndex = Math.min(currentPage * RESIDENTS_PER_PAGE, filteredResidents.length);
  const totalDetails = residentsWithHistory.reduce((sum, resident) => sum + resident.details.length, 0);
  const readyCount = totalDetails;

  useEffect(() => {
    if (!selectedResident) return;

    const residentId = parsePositiveId(selectedResident.residentId);
    if (!residentId) return;

    const controllers: AbortController[] = [];

    selectedResident.details.forEach((detail) => {
      if (detail.source === "history") return;

      const detailId = parsePositiveId(detail.detailId);
      if (!detailId) return;

      const key = getRecordKey(selectedResident.residentId, detail.detailId);
      if (photoPreloadKeysRef.current.has(key)) return;
      photoPreloadKeysRef.current.add(key);

      setDetailStates((current) => ({
        ...current,
        [key]: buildDetailLoadState(current[key], {
          isLoadingPhotos: true,
          photosError: null,
        }),
      }));

      const controller = createTrackedController();
      controllers.push(controller);

      void listResidentCareDetailPhotos(residentId, detailId, 0, PHOTOS_PER_PAGE, {
        signal: controller.signal,
      })
        .then((photoPage) => {
          if (controller.signal.aborted) return;
          preloadPhotoThumbnails(photoPage.photos);
          setDetailStates((current) => ({
            ...current,
            [key]: buildDetailLoadState(current[key], {
              photos: photoPage.photos,
              photoPage: photoPage.page,
              photoTotalPages: photoPage.totalPages,
              photoHasNext: photoPage.hasNext,
              totalPhotos: photoPage.totalElements,
              isLoadingPhotos: false,
              photosError: null,
            }),
          }));
        })
        .catch((error) => {
          if (isAbortError(error)) return;
          setDetailStates((current) => ({
            ...current,
            [key]: buildDetailLoadState(current[key], {
              isLoadingPhotos: false,
              photosError: "사진 목록을 불러오지 못했습니다.",
            }),
          }));
        })
        .finally(() => {
          releaseTrackedController(controller);
        });
    });

    return () => {
      controllers.forEach((controller) => controller.abort());
    };
  }, [createTrackedController, releaseTrackedController, selectedResident]);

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
        [key]: buildDetailLoadState(current[key], {
          isLoading: true,
          error: null,
          photosError: null,
        }),
      }));

      const shouldFetchPhotos = !photoPreloadKeysRef.current.has(key);
      if (shouldFetchPhotos) {
        photoPreloadKeysRef.current.add(key);
      }

      const controller = createTrackedController();
      void (async () => {
        try {
          if (shouldFetchPhotos) {
            const [detail, photoPage] = await Promise.all([
              getResidentCareDetail(residentId, detailId, { signal: controller.signal }),
              listResidentCareDetailPhotos(residentId, detailId, 0, PHOTOS_PER_PAGE, {
                signal: controller.signal,
              }).then((page) => {
                preloadPhotoThumbnails(page.photos);
                return page;
              }),
            ]);

            if (controller.signal.aborted) return;
            setDetailStates((current) => ({
              ...current,
              [key]: buildDetailLoadState(current[key], {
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
              }),
            }));
            return;
          }

          const detail = await getResidentCareDetail(residentId, detailId, { signal: controller.signal });

          if (controller.signal.aborted) return;
          setDetailStates((current) => ({
            ...current,
            [key]: buildDetailLoadState(current[key], {
              isLoading: false,
              error: null,
              detail,
            }),
          }));
        } catch (error) {
          if (isAbortError(error)) return;
          setDetailStates((current) => ({
            ...current,
            [key]: buildDetailLoadState(current[key], {
              isLoading: false,
              error: "상세 기록을 불러오지 못했습니다.",
              isLoadingPhotos: false,
            }),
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
                photosError: "사진 목록을 불러오지 못했습니다.",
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

  const resolvePhotoUrl = useCallback(
    async (residentIdValue: string, detailIdValue: string, photoId: number) => {
      const residentId = parsePositiveId(residentIdValue);
      const detailId = parsePositiveId(detailIdValue);
      if (!residentId || !detailId) {
        throw new Error("Invalid management detail photo URL context");
      }
      const response = await getResidentCareDetailPhotoUrl(residentId, detailId, photoId);
      return response.photoUrl;
    },
    [],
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
    if (!activeDetailId) return;
    const selectedSendId = expandedSendIdByDetailId[activeDetailId];
    if (!selectedSendId) return;
    loadSendDetail(selectedSendId);
  }, [activeDetailId, expandedSendIdByDetailId, loadSendDetail]);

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
    resolvePhotoUrl,
    loadSendDetail,
  };
}
