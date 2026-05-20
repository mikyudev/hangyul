import {
  CalendarDays,
  Camera,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
  listGuardianPortalDetailPhotos,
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
): Promise<GalleryPhoto[]> {
  try {
    const page = await listGuardianPortalResidentPhotos(resident.residentId, resident.facilityId, 0, 50);
    return page.photos.map((photo) => {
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
  } catch {
    const photoGroups = await Promise.all(
      details.map((detail) =>
        listGuardianPortalDetailPhotos(resident.residentId, detail.detailId, resident.facilityId, 0, 50)
          .then((page) =>
            page.photos.map((photo) => ({
              ...photo,
              detailId: detail.detailId,
              residentId: detail.residentId,
              residentName: detail.residentName,
              recordDate: detail.recordDate,
              detailHref: buildGuardianDetailHref(resident, detail),
            })),
          )
          .catch(() => [] as GalleryPhoto[]),
      ),
    );

    return photoGroups.flat();
  }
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
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const {
    guardianName,
    residents,
    selectedResident,
    selectedResidentId,
    selectedDetails,
    residentState,
    errorMessage: residentErrorMessage,
    setSelectedResidentId,
  } = useGuardianResidentDetails({
    detailErrorMessage: "사진과 연결된 기록 목록을 불러오지 못했습니다.",
  });

  useEffect(() => {
    if (!selectedResident) {
      setPhotos([]);
      setPhotoState(residentState === "ready" ? "ready" : "idle");
      return;
    }

    if (residentState !== "ready") {
      setPhotos([]);
      setPhotoState("idle");
      return;
    }

    let cancelled = false;
    setPhotoState("loading");
    setPhotoErrorMessage("");
    setPhotos([]);
    setSelectedPhotoIndex(null);

    loadResidentGalleryPhotos(selectedResident, selectedDetails)
      .then((galleryPhotos) => {
        if (cancelled) return;
        setPhotos(sortPhotos(galleryPhotos));
        setPhotoState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setPhotoState("error");
        setPhotoErrorMessage("사진 목록을 불러오지 못했습니다.");
      });

    return () => {
      cancelled = true;
    };
  }, [residentState, selectedDetails, selectedResident]);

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
  const errorMessage = residentState === "error" ? residentErrorMessage : photoErrorMessage;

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

  const isLoading = residentState === "loading" || photoState === "loading";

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
                        <img src={photo.photoUrl} alt={`${formatDateLabel(photo.recordDate)} 활동 사진`} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.035]" />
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
              <img src={selectedPhoto.photoUrl} alt={`${formatDateLabel(selectedPhoto.recordDate)} 활동 사진 크게 보기`} className="max-h-[78vh] w-full object-contain" />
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
