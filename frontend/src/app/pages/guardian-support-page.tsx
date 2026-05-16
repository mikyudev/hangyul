import {
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  Clock,
  FileText,
  Home,
  Phone,
  UserRound,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getCurrentUser } from "../lib/auth-api";
import {
  getGuardianPortalDetail,
  listGuardianPortalDetails,
  listGuardianPortalResidents,
  type GuardianPortalDetail,
  type GuardianPortalResident,
} from "../lib/records-api";

type LoadState = "idle" | "loading" | "ready" | "error";

const BRAND_NAME = "한결";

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

function formatPhoneNumber(phone: string | null | undefined) {
  const value = phone?.trim();
  return value || "전화번호 준비 중";
}

function toTelHref(phone: string | null | undefined) {
  const digits = phone?.replace(/[^\d+]/g, "") ?? "";
  return digits ? `tel:${digits}` : "";
}

function sortLatestFirst<T extends { recordDate: string; detailId: number }>(details: T[]) {
  return [...details].sort((a, b) => {
    const dateCompare = b.recordDate.localeCompare(a.recordDate);
    if (dateCompare !== 0) return dateCompare;
    return b.detailId - a.detailId;
  });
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

export function GuardianSupportPage() {
  const [guardianName, setGuardianName] = useState("보호자");
  const [residents, setResidents] = useState<GuardianPortalResident[]>([]);
  const [selectedResidentId, setSelectedResidentId] = useState<number | null>(null);
  const [residentState, setResidentState] = useState<LoadState>("idle");
  const [contactState, setContactState] = useState<LoadState>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [latestDetail, setLatestDetail] = useState<GuardianPortalDetail | null>(null);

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
      setLatestDetail(null);
      setContactState(residentState === "ready" ? "ready" : "idle");
      return;
    }

    let cancelled = false;
    setContactState("loading");
    setErrorMessage("");
    setLatestDetail(null);

    listGuardianPortalDetails(selectedResident.residentId)
      .then((response) => {
        const latest = sortLatestFirst(response.details)[0] ?? null;
        if (!latest) return null;
        return getGuardianPortalDetail(selectedResident.residentId, latest.detailId, selectedResident.facilityId);
      })
      .then((detail) => {
        if (cancelled) return;
        setLatestDetail(detail);
        setContactState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setContactState("error");
        setErrorMessage("시설 연락처를 불러오지 못했습니다.");
      });

    return () => {
      cancelled = true;
    };
  }, [residentState, selectedResident]);

  const phoneNumber = latestDetail?.facilityContactPhone ?? null;
  const telHref = toTelHref(phoneNumber);
  const facilityName = latestDetail?.facilityName?.trim() || "시설";
  const isLoading = residentState === "loading" || contactState === "loading";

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
              <FileText className="h-5 w-5 text-[#5A6880]" />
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

      <main className="mx-auto w-full max-w-[1180px] px-5 py-6 pb-24 md:pb-12">
        <a href="/guardian/portal" className="mb-5 inline-flex items-center gap-2 text-[14px] text-[#526072]" style={{ fontWeight: 760 }}>
          <ChevronLeft className="h-4 w-4" />
          홈으로
        </a>

        <section className="border-b border-[#D8E1EC] pb-5">
          <p className="flex items-center gap-2 text-[14px] text-[#23734F]" style={{ fontWeight: 850 }}>
            <Phone className="h-4 w-4" />
            전화 문의
          </p>
          <h1 className="mt-2 break-keep text-[34px] leading-tight text-[#07162E] md:text-[46px]" style={{ fontWeight: 940 }}>
            시설 대표 번호로 바로 문의하세요
          </h1>
          <p className="mt-3 max-w-[720px] break-keep text-[16px] leading-relaxed text-[#526072]">
            어르신 생활, 기록, 사진에 대해 궁금한 점이 있으면 시설로 연락하실 수 있습니다.
          </p>
        </section>

        <ResidentTabs residents={residents} selectedResidentId={selectedResidentId} onSelect={setSelectedResidentId} />

        {residentState === "error" || contactState === "error" ? (
          <p className="mb-5 rounded-[10px] border border-[#F5C7C7] bg-[#FFF5F5] p-5 text-[15px] text-[#C03434]">
            {errorMessage}
          </p>
        ) : null}

        <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="rounded-[12px] border border-[#C6D1DE] bg-[#F8FAFC] p-6 md:p-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-center">
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[14px] bg-[#E1F1E8] text-[#23734F]">
                <Phone className="h-10 w-10" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] text-[#526072]" style={{ fontWeight: 780 }}>
                  {isLoading ? "시설 연락처 확인 중" : facilityName}
                </p>
                <h2 className="mt-2 break-all text-[36px] leading-tight text-[#07162E] md:text-[46px]" style={{ fontWeight: 940 }}>
                  {isLoading ? "잠시만 기다려 주세요" : formatPhoneNumber(phoneNumber)}
                </h2>
                <p className="mt-3 break-keep text-[15px] leading-relaxed text-[#526072]">
                  통화 연결 전 선택하신 어르신과 시설명을 한 번 더 확인해 주세요.
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              {telHref ? (
                <a href={telHref} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[8px] bg-[#071D36] px-6 text-[17px] text-white md:hidden" style={{ fontWeight: 880 }}>
                  <Phone className="h-5 w-5" />
                  전화 걸기
                </a>
              ) : (
                <button type="button" disabled className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[8px] bg-[#AAB4C2] px-6 text-[17px] text-white md:hidden" style={{ fontWeight: 880 }}>
                  <Phone className="h-5 w-5" />
                  전화번호 준비 중
                </button>
              )}
              <a href="/guardian/portal/records" className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[8px] border border-[#C6D1DE] bg-white px-6 text-[16px] text-[#13233C]" style={{ fontWeight: 820 }}>
                <FileText className="h-5 w-5" />
                기록 먼저 보기
              </a>
            </div>
          </div>

          <aside>
            <section className="flex h-full min-h-[260px] flex-col justify-center rounded-[12px] border border-[#C6D1DE] bg-white p-7">
              <Clock className="h-8 w-8 text-[#23734F]" />
              <h2 className="mt-4 text-[24px] text-[#13233C]" style={{ fontWeight: 900 }}>
                문의 전 확인
              </h2>
              <p className="mt-3 break-keep text-[16px] leading-relaxed text-[#66758A]">
                시설 운영시간과 상황에 따라 연결이 지연될 수 있습니다. 급한 내용은 전화로 먼저 문의해 주세요.
              </p>
              <div className="mt-5 rounded-[10px] border border-[#E1E7EF] bg-[#F8FAFC] p-4 text-[14px] leading-relaxed text-[#526072]">
                전화 문의 전 최근 기록을 먼저 확인하면 시설과 더 빠르게 이야기할 수 있어요.
              </div>
            </section>
          </aside>
        </section>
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
    </div>
  );
}
