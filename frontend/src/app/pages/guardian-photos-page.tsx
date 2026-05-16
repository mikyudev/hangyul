import {
  BarChart3,
  Bell,
  CalendarDays,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Home,
  Image as ImageIcon,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getCurrentUser } from "../lib/auth-api";
import {
  listGuardianPortalDetailPhotos,
  listGuardianPortalDetails,
  listGuardianPortalResidents,
  type GuardianPortalDetailSummary,
  type GuardianPortalPhotoItem,
  type GuardianPortalResident,
} from "../lib/records-api";

type LoadState = "idle" | "loading" | "ready" | "error";

type GalleryPhoto = GuardianPortalPhotoItem & {
  detailId: number;
  residentId: number;
  residentName: string;
  recordDate: string;
  detailHref: string;
};

const BRAND_NAME = "한결";
const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

function HangyeolTreeLogo({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 128 178" aria-hidden="true" focusable="false">
      <path d="M64 160V16" stroke="currentColor" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path
        fill="currentColor"
        d="M64 44C51.5 30.5 38.5 30.5 26.5 34.5C33 53.5 48.5 62 64 61.5C79.5 62 95 53.5 101.5 34.5C89.5 30.5 76.5 30.5 64 44Z"
      />
      <path
        fill="currentColor"
        d="M64 79C46.5 60.5 29.5 60 15.5 66.5C25 91 43.5 102 64 101C84.5 102 103 91 112.5 66.5C98.5 60 81.5 60.5 64 79Z"
      />
      <path
        fill="currentColor"
        d="M64 116C42.5 91.5 20 91.5 4.5 100C18 130 40.5 143 64 140.5C87.5 143 110 130 123.5 100C108 91.5 85.5 91.5 64 116Z"
      />
    </svg>
  );
}

function formatDateLabel(dateText: string) {
  const date = new Date(`${dateText}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateText;
  return `${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")} (${WEEKDAY_LABELS[date.getDay()]})`;
}

function formatUploadedAt(uploadedAt: string) {
  if (!uploadedAt) return "";
  const date = new Date(uploadedAt);
  if (Number.isNaN(date.getTime())) return "";
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function buildDetailHref(resident: GuardianPortalResident, detail: GuardianPortalDetailSummary) {
  const search = new URLSearchParams({ facilityId: String(resident.facilityId) });
  return `/guardian/portal/residents/${detail.residentId}/details/${detail.detailId}?${search.toString()}`;
}

function sortDetails(details: GuardianPortalDetailSummary[]) {
  return [...details].sort((a, b) => {
    const dateCompare = b.recordDate.localeCompare(a.recordDate);
    if (dateCompare !== 0) return dateCompare;
    return b.detailId - a.detailId;
  });
}

function sortPhotos(photos: GalleryPhoto[]) {
  return [...photos].sort((a, b) => {
    const dateCompare = b.recordDate.localeCompare(a.recordDate);
    if (dateCompare !== 0) return dateCompare;
    const uploadCompare = (b.uploadedAt ?? "").localeCompare(a.uploadedAt ?? "");
    if (uploadCompare !== 0) return uploadCompare;
    return b.photoId - a.photoId;
  });
}

function NotificationBell() {
  return (
    <span className="relative inline-flex h-10 w-10 items-center justify-center">
      <Bell className="h-6 w-6 text-[#0B1D38]" />
      <span className="absolute right-1 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F04452] px-1 text-[11px] leading-none text-white">
        3
      </span>
    </span>
  );
}

function ResidentTabs({
  residents,
  selectedResidentId,
  onSelect,
}: {
  residents: GuardianPortalResident[];
  selectedResidentId: number | null;
  onSelect: (residentId: number) => void;
}) {
  return (
    <div className="flex gap-2.5 overflow-x-auto py-3">
      {residents.map((resident) => {
        const selected = resident.residentId === selectedResidentId;
        return (
          <button
            key={resident.residentId}
            type="button"
            onClick={() => onSelect(resident.residentId)}
            className={`min-h-[52px] shrink-0 rounded-[10px] border px-6 text-[16px] transition ${
              selected
                ? "border-[#23734F] bg-[#23734F] text-white shadow-[0_14px_24px_-20px_rgba(35,115,79,0.8)]"
                : "border-[#C7D1DE] bg-white text-[#2D3A4D] hover:border-[#23734F]"
            }`}
            style={{ fontWeight: 840 }}
          >
            {resident.residentName}
            {resident.room ? <span className={selected ? "ml-2 text-white/78" : "ml-2 text-[#66758A]"}>{resident.room}</span> : null}
          </button>
        );
      })}
    </div>
  );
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
  const [guardianName, setGuardianName] = useState("보호자");
  const [residents, setResidents] = useState<GuardianPortalResident[]>([]);
  const [selectedResidentId, setSelectedResidentId] = useState<number | null>(null);
  const [residentState, setResidentState] = useState<LoadState>("idle");
  const [photoState, setPhotoState] = useState<LoadState>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser()
      .then((user) => {
        if (cancelled) return;
        const nextName = user.nickname?.trim() || user.name.trim();
        if (nextName) setGuardianName(nextName);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setResidentState("loading");
    setErrorMessage("");

    listGuardianPortalResidents()
      .then((response) => {
        if (cancelled) return;
        setResidents(response.residents);
        setSelectedResidentId(response.residents[0]?.residentId ?? null);
        setResidentState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setResidentState("error");
        setErrorMessage("연결된 어르신 정보를 불러오지 못했습니다.");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedResident = useMemo(
    () => residents.find((resident) => resident.residentId === selectedResidentId) ?? null,
    [residents, selectedResidentId],
  );

  useEffect(() => {
    if (!selectedResident) {
      setPhotos([]);
      setPhotoState(residentState === "ready" ? "ready" : "idle");
      return;
    }

    let cancelled = false;
    setPhotoState("loading");
    setErrorMessage("");
    setPhotos([]);
    setSelectedPhotoIndex(null);

    listGuardianPortalDetails(selectedResident.residentId)
      .then(async (response) => {
        const details = sortDetails(response.details);
        const photoGroups = await Promise.all(
          details.map((detail) =>
            listGuardianPortalDetailPhotos(selectedResident.residentId, detail.detailId, selectedResident.facilityId, 0, 80)
              .then((page) =>
                page.photos.map((photo) => ({
                  ...photo,
                  detailId: detail.detailId,
                  residentId: detail.residentId,
                  residentName: detail.residentName,
                  recordDate: detail.recordDate,
                  detailHref: buildDetailHref(selectedResident, detail),
                })),
              )
              .catch(() => [] as GalleryPhoto[]),
          ),
        );

        if (cancelled) return;
        setPhotos(sortPhotos(photoGroups.flat()));
        setPhotoState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setPhotoState("error");
        setErrorMessage("사진 목록을 불러오지 못했습니다.");
      });

    return () => {
      cancelled = true;
    };
  }, [residentState, selectedResident]);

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
    <div className="min-h-[var(--app-vh)] bg-white text-[#101A2E]">
      <header className="sticky top-0 z-30 border-b border-[#C8D3DF] bg-white">
        <div className="mx-auto flex min-h-[78px] w-full max-w-[1440px] items-center px-5">
          <a href="/guardian/portal" className="flex items-center gap-3">
            <HangyeolTreeLogo className="h-9 w-7 text-[#10241D]" />
            <span className="text-[25px] text-[#0C1E39]" style={{ fontWeight: 900 }}>
              {BRAND_NAME}
            </span>
          </a>
          <nav className="ml-auto hidden h-[78px] items-center gap-8 whitespace-nowrap text-[16px] text-[#17233C] md:flex" style={{ fontWeight: 820 }}>
            <a href="/guardian/portal" className="flex items-center gap-2">
              <Home className="h-5 w-5 text-[#5A6880]" />홈
            </a>
            <a href="/guardian/portal/records" className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#5A6880]" />
              기록
            </a>
            <a href="/guardian/portal/programs" className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-[#5A6880]" />
              프로그램 일정
            </a>
            <a href="/guardian/portal/insights" className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#5A6880]" />
              변화 리포트
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-3 md:ml-8">
            <NotificationBell />
            <button type="button" className="hidden items-center gap-2 text-[15px] text-[#17233C] md:flex" style={{ fontWeight: 820 }}>
              {guardianName}님
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] px-5 py-6 pb-24 md:pb-10">
        <section className="border-b border-[#D8E1EC] pb-5">
          <p className="flex items-center gap-2 text-[14px] text-[#23734F]" style={{ fontWeight: 850 }}>
            <ImageIcon className="h-4 w-4" />
            사진 모아보기
          </p>
          <div className="mt-2 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="break-keep text-[34px] leading-tight text-[#07162E] md:text-[44px]" style={{ fontWeight: 940 }}>
                지금까지 받은 사진을 한곳에서 확인하세요
              </h1>
              <p className="mt-3 max-w-[720px] break-keep text-[16px] leading-relaxed text-[#526072]">
                시설에서 보내준 활동 사진을 날짜별로 모아 보여드립니다. 사진을 누르면 크게 볼 수 있어요.
              </p>
            </div>
            <div className="grid w-full grid-cols-2 gap-3 md:w-[430px]">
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
              <div className="flex min-h-[92px] items-center gap-3 rounded-[10px] border border-[#C7D1DE] bg-white px-4 py-3 shadow-[0_16px_34px_-30px_rgba(15,34,62,0.45)]">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[8px] bg-[#EEF4FF] text-[#2D68D8]">
                  <CalendarDays className="h-6 w-6" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] text-[#66758A]">기록 날짜</span>
                  <span className="mt-1 block text-[26px] leading-none text-[#07162E]" style={{ fontWeight: 930 }}>
                    {groupedPhotos.length}일
                  </span>
                </span>
              </div>
            </div>
          </div>
        </section>

        <ResidentTabs residents={residents} selectedResidentId={selectedResidentId} onSelect={setSelectedResidentId} />

        {residentState === "error" || photoState === "error" ? (
          <p className="mb-5 rounded-[10px] border border-[#F5C7C7] bg-[#FFF5F5] p-5 text-[15px] text-[#C03434]">
            {errorMessage}
          </p>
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
                    const photoIndex = photos.findIndex((item) => item.photoId === photo.photoId && item.detailId === photo.detailId);
                    return (
                      <button
                        key={`${photo.detailId}-${photo.photoId}`}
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
                          {formatUploadedAt(photo.uploadedAt) ? <span className="block text-[12px] text-white/82">{formatUploadedAt(photo.uploadedAt)} 등록</span> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-[#D8E1EC] bg-white/96 px-5 pb-4 pt-3 shadow-[0_-14px_34px_-28px_rgba(17,24,39,0.45)] backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-[430px] grid-cols-3 text-center text-[12px] text-[#243247]">
          {[
            { icon: Home, label: "홈", href: "/guardian/portal" },
            { icon: CalendarDays, label: "일정", href: "/guardian/portal/programs" },
            { icon: UserRound, label: "마이", href: "/guardian/portal/mypage" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <a key={item.label} href={item.href} className="flex flex-col items-center gap-1">
                <Icon className={`h-7 w-7 ${item.active ? "text-[#23734F]" : "text-[#6B7789]"}`} />
                <span style={{ fontWeight: item.active ? 840 : 720 }}>{item.label}</span>
              </a>
            );
          })}
        </div>
      </nav>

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
                  {formatUploadedAt(selectedPhoto.uploadedAt) ? ` · ${formatUploadedAt(selectedPhoto.uploadedAt)} 등록` : ""}
                </p>
              </div>
              <a href={selectedPhoto.detailHref} className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] bg-white px-4 text-[14px] text-[#071D36]" style={{ fontWeight: 840 }}>
                해당 기록 보기
                <ChevronRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
