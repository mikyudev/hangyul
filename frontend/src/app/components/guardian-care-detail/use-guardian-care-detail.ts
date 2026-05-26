import { useEffect, useRef, useState } from "react";
import { ApiError } from "../../lib/api-client";
import {
  getResidentCareDetail,
  getResidentCareDetailPhotoUrl,
  listResidentCareDetailPhotos,
} from "../../lib/management-api";
import {
  getGuardianPortalDetailPhotoUrl,
  getGuardianPortalDetail,
  listGuardianPortalDetailPhotos,
  type GuardianPortalPhotoItem,
} from "../../lib/records-api";
import {
  DETAIL_PHOTO_PAGE_SIZE,
  mapGuardianPortalDetail,
  normalizeManagementPhotoPage,
  parseNumericIdsFromUrl,
  type DetailLoadStatus,
  type GuardianCareDetail,
} from "./detail-data";

type UseGuardianCareDetailParams = {
  routeKey: string;
  isAdminPreview: boolean;
};

function preloadPhotoThumbnails(photos: Array<{ thumbnailUrl?: string | null }>) {
  if (typeof Image === "undefined") return;

  photos.forEach((photo) => {
    if (!photo.thumbnailUrl) return;
    const image = new Image();
    image.decoding = "async";
    image.src = photo.thumbnailUrl;
  });
}

export function useGuardianCareDetail({
  routeKey,
  isAdminPreview,
}: UseGuardianCareDetailParams) {
  const [detailStatus, setDetailStatus] = useState<DetailLoadStatus>("loading");
  const [detailData, setDetailData] = useState<GuardianCareDetail | null>(null);
  const [photos, setPhotos] = useState<GuardianPortalPhotoItem[]>([]);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [photosLoadingMore, setPhotosLoadingMore] = useState(false);
  const [photosError, setPhotosError] = useState(false);
  const [photoPage, setPhotoPage] = useState(0);
  const [photoTotalPages, setPhotoTotalPages] = useState(0);
  const [photoHasNext, setPhotoHasNext] = useState(false);
  const activeRouteKeyRef = useRef(routeKey);

  useEffect(() => {
    activeRouteKeyRef.current = routeKey;
    const { residentId, detailId, facilityId } = parseNumericIdsFromUrl();
    if (
      residentId === null ||
      detailId === null ||
      (!isAdminPreview && facilityId === null)
    ) {
      setDetailStatus("invalid");
      setDetailData(null);
      setPhotos([]);
      setPhotosLoading(false);
      setPhotosLoadingMore(false);
      setPhotosError(false);
      setPhotoPage(0);
      setPhotoTotalPages(0);
      setPhotoHasNext(false);
      return;
    }

    let cancelled = false;
    const abortController = new AbortController();
    setDetailStatus("loading");
    setDetailData(null);
    setPhotos([]);
    setPhotosLoading(true);
    setPhotosLoadingMore(false);
    setPhotosError(false);
    setPhotoPage(0);
    setPhotoTotalPages(0);
    setPhotoHasNext(false);

    const detailRequest = isAdminPreview
      ? getResidentCareDetail(residentId, detailId)
      : getGuardianPortalDetail(residentId, detailId, facilityId);

    detailRequest
      .then((detail) => {
        if (!cancelled) {
          setDetailData(mapGuardianPortalDetail(detail));
          setDetailStatus("ready");
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setDetailData(null);
        if (err instanceof ApiError && err.status === 403) {
          setDetailStatus("forbidden");
        } else if (err instanceof ApiError && err.status === 404) {
          setDetailStatus("notFound");
        } else if (err instanceof ApiError && err.status === 400) {
          setDetailStatus("invalid");
        } else if (err instanceof ApiError && err.status === 401) {
          setDetailStatus("authFailed");
        } else {
          setDetailStatus("error");
        }
      });

    const photosRequest = isAdminPreview
      ? listResidentCareDetailPhotos(
          residentId,
          detailId,
          0,
          DETAIL_PHOTO_PAGE_SIZE,
          { signal: abortController.signal },
        ).then(normalizeManagementPhotoPage)
      : listGuardianPortalDetailPhotos(
          residentId,
          detailId,
          facilityId,
          0,
          DETAIL_PHOTO_PAGE_SIZE,
          { signal: abortController.signal },
        );

    photosRequest
      .then((page) => {
        if (!cancelled) {
          preloadPhotoThumbnails(page.photos);
          setPhotos(page.photos);
          setPhotoPage(page.page);
          setPhotoTotalPages(page.totalPages);
          setPhotoHasNext(page.hasNext && page.page + 1 < page.totalPages);
        }
      })
      .catch(() => {
        if (!cancelled) setPhotosError(true);
      })
      .finally(() => {
        if (!cancelled) setPhotosLoading(false);
      });

    return () => {
      cancelled = true;
      abortController.abort();
    };
  }, [isAdminPreview, routeKey]);

  const loadMorePhotos = () => {
    if (photosLoading || photosLoadingMore || !photoHasNext) return;

    const { residentId, detailId, facilityId } = parseNumericIdsFromUrl();
    if (
      residentId === null ||
      detailId === null ||
      (!isAdminPreview && facilityId === null)
    ) return;

    const nextPage = photoPage + 1;
    if (photoTotalPages > 0 && nextPage >= photoTotalPages) {
      setPhotoHasNext(false);
      return;
    }

    const requestRouteKey = routeKey;
    setPhotosLoadingMore(true);
    setPhotosError(false);

    const photosRequest = isAdminPreview
      ? listResidentCareDetailPhotos(
          residentId,
          detailId,
          nextPage,
          DETAIL_PHOTO_PAGE_SIZE,
        ).then(normalizeManagementPhotoPage)
      : listGuardianPortalDetailPhotos(
          residentId,
          detailId,
          facilityId,
          nextPage,
          DETAIL_PHOTO_PAGE_SIZE,
        );

    photosRequest
      .then((page) => {
        if (activeRouteKeyRef.current !== requestRouteKey) return;

        setPhotos((current) => {
          const existingPhotoIds = new Set(current.map((photo) => photo.photoId));
          const nextPhotos = page.photos.filter((photo) => !existingPhotoIds.has(photo.photoId));
          return [...current, ...nextPhotos];
        });
        setPhotoPage(page.page);
        setPhotoTotalPages(page.totalPages);
        setPhotoHasNext(page.hasNext && page.page + 1 < page.totalPages);
      })
      .catch(() => {
        if (activeRouteKeyRef.current === requestRouteKey) {
          setPhotosError(true);
        }
      })
      .finally(() => {
        if (activeRouteKeyRef.current === requestRouteKey) {
          setPhotosLoadingMore(false);
        }
      });
  };

  const resolvePhotoUrl = async (photoId: number) => {
    const { residentId, detailId, facilityId } = parseNumericIdsFromUrl();
    if (
      residentId === null ||
      detailId === null ||
      (!isAdminPreview && facilityId === null)
    ) {
      throw new Error("Invalid detail photo URL context");
    }

    const response = isAdminPreview
      ? await getResidentCareDetailPhotoUrl(residentId, detailId, photoId)
      : await getGuardianPortalDetailPhotoUrl(residentId, detailId, photoId, facilityId);
    return response.photoUrl;
  };

  return {
    detailStatus,
    detailData,
    photos,
    photosLoading,
    photosLoadingMore,
    photosError,
    photoHasNext,
    loadMorePhotos,
    resolvePhotoUrl,
  };
}
