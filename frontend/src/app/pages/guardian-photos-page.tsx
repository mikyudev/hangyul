import {
  CalendarDays,
  Camera,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { GuardianBottomNav } from "../components/guardian-bottom-nav";
import { GuardianErrorAlert } from "../components/guardian-alert";
import { GuardianHeader } from "../components/guardian-header";
import { GuardianPageIntro } from "../components/guardian-page-intro";
import { GuardianPageMain } from "../components/guardian-page-main";
import { GuardianResidentTabs } from "../components/guardian-resident-tabs";
import { useGuardianResidentDetails } from "../hooks/use-guardian-resident-details";
import { formatDateLabel, formatTimeLabel } from "../lib/guardian-date-utils";
import { GUARDIAN_ROUTES } from "../lib/guardian-routes";
import { buildGuardianDetailHref } from "../lib/guardian-resident-utils";
import type { GuardianLoadState as LoadState } from "../lib/guardian-ui-types";
import {
  listGuardianPortalResidentPhotos,
  type GuardianPortalDetailSummary,
  type GuardianPortalPhotoItem,
  type GuardianPortalResident,
} from "../lib/records-api";

type GalleryPhoto = GuardianPortalPhotoItem & {
  detailId: number | null;
  residentId: number;
  residentName: string;
  recordDate: string;
  detailHref: string | null;
};

const PHOTO_PAGE_SIZE = 20;

type PhotoPageCacheEntry = {
  photos: GalleryPhoto[];
  page: number;
  totalPages: number;
  hasNext: boolean;
};

function sortPhotos(photos: GalleryPhoto[]) {
  return [...photos].sort((a, b) => {
    const dateCompare = b.recordDate.localeCompare(a.recordDate);
    if (dateCompare !== 0) return dateCompare;
    const uploadCompare = (b.uploadedAt ?? "").localeCompare(a.uploadedAt ?? "");
    if (uploadCompare !== 0) return uploadCompare;
    return b.photoId - a.photoId;
  });
}

async function loadResidentGalleryPhotos(
  resident: GuardianPortalResident,
  details: GuardianPortalDetailSummary[],
  pageNumber: number,
  signal?: AbortSignal,
): Promise<PhotoPageCacheEntry> {
  const page = await listGuardianPortalResidentPhotos(
    resident.residentId,
    resident.facilityId,
    pageNumber,
    PHOTO_PAGE_SIZE,
    { signal },
  );
  const photos = page.photos.map((photo) => {
    const recordDate = photo.targetDate ?? photo.uploadedAt?.slice(0, 10) ?? "";
    const detail = details.find((item) => item.recordDate === recordDate) ?? null;
    return {
      ...photo,
      detailId: detail?.detailId ?? null,
      residentId: resident.residentId,
      residentName: resident.residentName,
      recordDate,
      detailHref: detail ? buildGuardianDetailHref(resident, detail) : null,
    };
  });
  return {
    photos,
    page: page.page,
    totalPages: page.totalPages,
    hasNext: page.hasNext && page.page + 1 < page.totalPages,
  };
}

function GalleryEmpty({ state }: { state: LoadState }) {
  const loading = state === "loading";
  return (
    <section className="flex min-h-[360px] items-center justify-center rounded-[12px] border border-dashed border-[#C6D1DE] bg-[#F8FAFC] px-6 text-center">
      <div>
        <Camera className="mx-auto h-12 w-12 text-[#8A97A8]" />
        <h2 className="mt-4 text-[24px] text-[#13233C]" style={{ fontWeight: 900 }}>
          {loading ? "사진을 불러오는 중입니다" : "아직 받은 사진이 없습니다"}
        </h2>
        <p className="mt-2 break-keep text-[15px] leading-relaxed text-[#66758A]">
          {loading
            ? "어르신 기록에 첨부된 사진을 날짜별로 모으고 있어요."
            : "시설에서 사진을 등록하면 이곳에서 날짜별로 한 번에 확인할 수 있어요."}
        </p>
      </div>
    </section>
  );
}

export function GuardianPhotosPage() {
  const [photoState, setPhotoState] = useState<LoadState>("idle");
  const [photoErrorMessage, setPhotoErrorMessage] = useState("");
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [photoPage, setPhotoPage] = useState(0);
  const [photoTotalPages, setPhotoTotalPages] = useState(0);
  const [photoHasNext, setPhotoHasNext] = useState(false);
  const [photosLoadingMore, setPhotosLoadingMore] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const photoCacheRef = useRef(new Map<string, PhotoPageCacheEntry>());
  const {
    guardianName,
    residents,
    selectedResident,
    selectedResidentId,
    selectedDetails,
    residentState,
    detailState,
    errorMessage: residentErrorMessage,
    setSelectedResidentId,
  } = useGuardianResidentDetails({
    detailErrorMessage: "사진과 연결된 기록 목록을 불러오지 못했습니다.",
  });

  useEffect(() => {
    if (!selectedResident) {
      setPhotos([]);
      setPhotoState(residentState === "ready" ? "ready" : "idle");
      setPhotoHasNext(false);
      return;
    }

    if (residentState !== "ready" || detailState !== "ready") {
      setPhotos([]);
      setPhotoState(residentState === "error" || detailState === "error" ? "error" : "loading");
      setPhotoHasNext(false);
      return;
    }

    const cacheKey = `${selectedResident.residentId}:${selectedResident.facilityId}`;
    const cached = photoCacheRef.current.get(cacheKey);
    if (cached) {
      setPhotos(cached.photos);
      setPhotoPage(cached.page);
      setPhotoTotalPages(cached.totalPages);
      setPhotoHasNext(cached.hasNext);
      setPhotoState("ready");
      setPhotoErrorMessage("");
      setSelectedPhotoIndex(null);
      return;
    }

    const abortController = new AbortController();
    setPhotoState("loading");
    setPhotoErrorMessage("");
    setPhotos([]);
    setPhotoPage(0);
    setPhotoTotalPages(0);
    setPhotoHasNext(false);
    setPhotosLoadingMore(false);
    setSelectedPhotoIndex(null);

    loadResidentGalleryPhotos(selectedResident, selectedDetails, 0, abortController.signal)
      .then((entry) => {
        const sortedPhotos = sortPhotos(entry.photos);
        const cachedEntry = { ...entry, photos: sortedPhotos };
        photoCacheRef.current.set(cacheKey, cachedEntry);
        setPhotos(sortedPhotos);
        setPhotoPage(entry.page);
        setPhotoTotalPages(entry.totalPages);
        setPhotoHasNext(entry.hasNext);
        setPhotoState("ready");
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setPhotoState("error");
        setPhotoErrorMessage("사진 목록을 불러오지 못했습니다.");
      });

    return () => {
      abortController.abort();
    };
  }, [detailState, residentState, selectedDetails, selectedResident]);

  const groupedPhotos = useMemo(() => {
    const groups = new Map<string, GalleryPhoto[]>();
    photos.forEach((photo) => {
      const next = groups.get(photo.recordDate) ?? [];
      next.push(photo);
      groups.set(photo.recordDate, next);
    });
    return Array.from(groups.entries()).map(([recordDate, items]) => ({ recordDate, items }));
  }, [photos]);

  const selectedPhoto = selectedPhotoIndex === null ? null : photos[selectedPhotoIndex] ?? null;
  const selectedUploadedTime = formatTimeLabel(selectedPhoto?.uploadedAt);
  const errorMessage = residentState === "error" || detailState === "error" ? residentErrorMessage : photoErrorMessage;

  const showPreviousPhoto = () => {
    setSelectedPhotoIndex((current) => {
      if (current === null || photos.length === 0) return current;
      return (current - 1 + photos.length) % photos.length;
    });
  };

  const showNextPhoto = () => {
    setSelectedPhotoIndex((current) => {
      if (current === null || photos.length === 0) return current;
      return (current + 1) % photos.length;
    });
  };

  const loadMorePhotos = () => {
    if (!selectedResident || photosLoadingMore || photoState !== "ready" || !photoHasNext) return;

    const nextPage = photoPage + 1;
    if (photoTotalPages > 0 && nextPage >= photoTotalPages) {
      setPhotoHasNext(false);
      return;
    }

    const cacheKey = `${selectedResident.residentId}:${selectedResident.facilityId}`;
    setPhotosLoadingMore(true);
    setPhotoErrorMessage("");

    loadResidentGalleryPhotos(selectedResident, selectedDetails, nextPage)
      .then((entry) => {
        setPhotos((current) => {
          const existingPhotoIds = new Set(current.map((photo) => photo.photoId));
          const nextPhotos = entry.photos.filter((photo) => !existingPhotoIds.has(photo.photoId));
          const mergedPhotos = sortPhotos([...current, ...nextPhotos]);
          photoCacheRef.current.set(cacheKey, {
            photos: mergedPhotos,
            page: entry.page,
            totalPages: entry.totalPages,
            hasNext: entry.hasNext,
          });
          return mergedPhotos;
        });
        setPhotoPage(entry.page);
        setPhotoTotalPages(entry.totalPages);
        setPhotoHasNext(entry.hasNext);
      })
      .catch(() => {
        setPhotoErrorMessage("사진을 추가로 불러오지 못했습니다.");
      })
      .finally(() => setPhotosLoadingMore(false));
  };

  const isLoading = residentState === "loading" || detailState === "loading" || photoState === "loading";

  return (
    <div className="min-h-[var(--app-vh)] bg-[#F5F8FB] text-[#101A2E]">
      <GuardianHeader guardianName={guardianName} />

      <GuardianPageMain className="pb-24 md:pb-10">
        <GuardianPageIntro title="사진 모아보기" description="날짜별 사진을 바로 확인할 수 있어요.">
          <div className="w-full md:w-[210px]">
            <div className="flex min-h-[92px] items-center gap-3 rounded-[10px] border border-[#C7D1DE] bg-white px-4 py-3 shadow-[0_16px_34px_-30px_rgba(15,34,62,0.45)]">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[8px] bg-[#EAF5EF] text-[#23734F]">
                <ImageIcon className="h-6 w-6" />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] text-[#66758A]">받은 사진</span>
                <span className="mt-1 block text-[26px] leading-none text-[#07162E]" style={{ fontWeight: 930 }}>
                  {photos.length}장
                </span>
              </span>
            </div>
          </div>
        </GuardianPageIntro>

        <GuardianResidentTabs residents={residents} selectedResidentId={selectedResidentId} onSelect={setSelectedResidentId} />

        {residentState === "error" || photoState === "error" ? (
          <GuardianErrorAlert message={errorMessage} className="mb-5" />
        ) : null}

        {photos.length === 0 ? (
          <GalleryEmpty state={isLoading ? "loading" : photoState} />
        ) : (
          <div className="space-y-9">
            {groupedPhotos.map((group) => (
              <section key={group.recordDate}>
                <div className="mb-3 flex items-center gap-3">
                  <CalendarDays className="h-5 w-5 text-[#23734F]" />
                  <h2 className="text-[22px] text-[#13233C]" style={{ fontWeight: 900 }}>
                    {formatDateLabel(group.recordDate)}
                  </h2>
                  <span className="rounded-full bg-[#EDF5F0] px-3 py-1 text-[13px] text-[#23734F]" style={{ fontWeight: 820 }}>
                    {group.items.length}장
                  </span>
                </div>

                <div className="grid auto-rows-[128px] grid-cols-2 gap-2 sm:grid-cols-3 md:auto-rows-[154px] lg:grid-cols-4 xl:grid-cols-5">
                  {group.items.map((photo, index) => {
                    const photoIndex = photos.findIndex((item) => item.photoId === photo.photoId);
                    const uploadedTime = formatTimeLabel(photo.uploadedAt);
                    return (
                      <button
                        key={`photo-${photo.photoId}`}
                        type="button"
                        onClick={() => setSelectedPhotoIndex(photoIndex)}
                        className={`group relative overflow-hidden rounded-[10px] border border-[#D8E1EC] bg-[#F3F6FA] text-left shadow-[0_16px_36px_-32px_rgba(17,24,39,0.45)] ${
                          index === 0 && group.items.length >= 4 ? "col-span-2 row-span-2" : ""
                        }`}
                      >
                        <img
                          src={photo.thumbnailUrl ?? photo.photoUrl ?? ""}
                          alt={`${formatDateLabel(photo.recordDate)} 활동 사진`}
                          loading="lazy"
                          decoding="async"
                          onError={(event) => {
                            if (photo.photoUrl && event.currentTarget.src !== photo.photoUrl) {
                              event.currentTarget.src = photo.photoUrl;
                            }
                          }}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.035]"
                        />
                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/62 to-transparent px-3 pb-3 pt-9 text-white opacity-0 transition group-hover:opacity-100">
                          <span className="block text-[14px]" style={{ fontWeight: 820 }}>
                            {formatDateLabel(photo.recordDate)}
                          </span>
                          {uploadedTime ? <span className="block text-[12px] text-white/82">{uploadedTime} 등록</span> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
            {photoHasNext ? (
              <button
                type="button"
                onClick={loadMorePhotos}
                disabled={photosLoadingMore}
                className="flex h-12 w-full items-center justify-center rounded-[8px] border border-[#C8D3DF] bg-white text-[15px] text-[#263247] shadow-[0_14px_28px_-28px_rgba(15,34,62,0.45)] disabled:cursor-not-allowed disabled:opacity-55"
                style={{ fontWeight: 840 }}
              >
                {photosLoadingMore ? "사진을 불러오는 중입니다" : "사진 더 보기"}
              </button>
            ) : null}
          </div>
        )}
      </GuardianPageMain>

      <GuardianBottomNav />

      {selectedPhoto ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06172B]/92 p-4 text-white">
          <button type="button" onClick={() => setSelectedPhotoIndex(null)} className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/12 text-white hover:bg-white/20" aria-label="사진 닫기">
            <X className="h-6 w-6" />
          </button>
          {photos.length > 1 ? (
            <>
              <button type="button" onClick={showPreviousPhoto} className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/12 hover:bg-white/20 sm:flex" aria-label="이전 사진">
                <ChevronLeft className="h-7 w-7" />
              </button>
              <button type="button" onClick={showNextPhoto} className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/12 hover:bg-white/20 sm:flex" aria-label="다음 사진">
                <ChevronRight className="h-7 w-7" />
              </button>
            </>
          ) : null}
          <div className="w-full max-w-[980px]">
            <div className="overflow-hidden rounded-[12px] bg-black">
              <img src={selectedPhoto.photoUrl ?? ""} alt={`${formatDateLabel(selectedPhoto.recordDate)} 활동 사진 크게 보기`} decoding="async" className="max-h-[78vh] w-full object-contain" />
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[20px]" style={{ fontWeight: 880 }}>
                  {formatDateLabel(selectedPhoto.recordDate)}
                </p>
                <p className="mt-1 text-[14px] text-white/72">
                  {selectedPhoto.residentName} 어르신 사진
                  {selectedUploadedTime ? ` · ${selectedUploadedTime} 등록` : ""}
                </p>
              </div>
              <a href={selectedPhoto.detailHref ?? GUARDIAN_ROUTES.records} className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] bg-white px-4 text-[14px] text-[#071D36]" style={{ fontWeight: 840 }}>
                {selectedPhoto.detailHref ? "해당 기록 보기" : "기록 목록 보기"}
                <ChevronRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
