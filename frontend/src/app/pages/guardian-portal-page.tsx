import {
  Bell,
  CalendarDays,
  Camera,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FileText,
  Heart,
  Home,
  ImageIcon,
  Leaf,
  MessageCircle,
  Megaphone,
  Phone,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type ComponentType, type TouchEvent } from "react";
import { getCurrentUser } from "../lib/auth-api";
import {
  listGuardianPortalDetails,
  listGuardianPortalResidents,
  type GuardianPortalDetailSummary,
  type GuardianPortalResident,
} from "../lib/records-api";

type DetailLoadState = "idle" | "loading" | "ready" | "error";
type IconType = ComponentType<{ className?: string }>;
type ComingSoonFeature = "방문 예약" | "1:1 문의" | "즐겨찾기";

const BRAND_NAME = "한결";
const HERO_ROTATE_MS = 5000;

const UI_TEXT = {
  loading: "기록을 불러오는 중입니다.",
  errResidents: "연결된 어르신 정보를 불러오지 못했습니다.",
  errDetails: "상세 기록 목록을 불러오지 못했습니다.",
  emptyResidents: "현재 연결된 어르신이 없습니다. 시설 관리자에게 문의해 주세요.",
  emptyDetails: "새로 도착한 어르신 소식이 없습니다.",
} as const;

function useTemporaryNotice() {
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(""), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return { notice, showNotice: setNotice };
}

function TodayRecordNotice({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="fixed left-1/2 top-5 z-50 w-[calc(100%-32px)] max-w-[560px] -translate-x-1/2 rounded-[12px] border border-[#BFDCC8] bg-white px-5 py-4 text-center text-[18px] text-[#071D36] shadow-[0_24px_64px_-34px_rgba(6,23,43,0.45)]" style={{ fontWeight: 860 }}>
      {message}
    </div>
  );
}

const recentRecordMeta = [
  {
    icon: ClipboardList,
    title: "오늘 소식",
    tone: "green",
    description: "식사, 활동, 건강 기록을 확인해 보세요.",
  },
  {
    icon: Heart,
    title: "건강 기록",
    tone: "pink",
    description: "어르신의 건강 상태가 정리되었습니다.",
  },
  {
    icon: UserRound,
    title: "활동 기록",
    tone: "purple",
    description: "오늘의 활동 참여 내용을 확인해 보세요.",
  },
  {
    icon: Camera,
    title: "사진 업데이트",
    tone: "blue",
    description: "새로운 사진이 등록되었을 수 있습니다.",
  },
] as const;

function formatRecordDate(dateText: string) {
  const date = new Date(`${dateText}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return { compact: dateText, weekday: "", display: dateText, full: dateText };
  }

  const weekday = new Intl.DateTimeFormat("ko-KR", { weekday: "short" }).format(date);
  const full = new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  })
    .format(date)
    .replace(/\s/g, "");

  return {
    compact: `${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`,
    weekday,
    display: `${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")} (${weekday})`,
    full,
  };
}

function formatToday() {
  const today = new Date();
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  })
    .format(today)
    .replace(/\s/g, "");
}

function getTodayRecordDate() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function buildDetailHref(resident: GuardianPortalResident, detail: GuardianPortalDetailSummary) {
  const search = new URLSearchParams({ facilityId: String(resident.facilityId) });
  return `/guardian/portal/residents/${detail.residentId}/details/${detail.detailId}?${search.toString()}`;
}

function getGuardianLabel(name: string) {
  const trimmed = name.trim();
  if (!trimmed || trimmed === "보호자") return "보호자님";
  return `${trimmed} 보호자님`;
}

function sortDetails(details: GuardianPortalDetailSummary[]) {
  return [...details].sort((a, b) => {
    const dateCompare = b.recordDate.localeCompare(a.recordDate);
    if (dateCompare !== 0) return dateCompare;
    return b.detailId - a.detailId;
  });
}

function getMonthInputValue(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthTitle(monthValue: string) {
  const [year, month] = monthValue.split("-");
  if (!year || !month) return monthValue;
  return `${year}년 ${Number(month)}월`;
}

function getMonthCalendarDays(monthValue: string) {
  const [yearText, monthText] = monthValue.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return [];

  const firstDay = new Date(year, month - 1, 1);
  const lastDate = new Date(year, month, 0).getDate();
  const leadingEmptyCount = firstDay.getDay();
  const days: Array<{ date: string; day: number; currentMonth: boolean }> = [];

  for (let index = 0; index < leadingEmptyCount; index += 1) {
    days.push({ date: "", day: 0, currentMonth: false });
  }

  for (let day = 1; day <= lastDate; day += 1) {
    days.push({
      date: `${yearText}-${monthText}-${String(day).padStart(2, "0")}`,
      day,
      currentMonth: true,
    });
  }

  while (days.length % 7 !== 0) {
    days.push({ date: "", day: 0, currentMonth: false });
  }

  return days;
}

function formatSelectedDate(dateValue: string) {
  if (!dateValue) return "날짜를 선택해 주세요";
  const date = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateValue;
  return new Intl.DateTimeFormat("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(date);
}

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

function LogoMark({ dark = false }: { dark?: boolean }) {
  return (
    <HangyeolTreeLogo className={`h-9 w-7 shrink-0 ${dark ? "text-white" : "text-[#10241D]"}`} />
  );
}

function NotificationBell({ dark = false, onClick }: { dark?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-[8px] transition hover:bg-[#EEF4F8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23734F] disabled:pointer-events-none"
      aria-label="알림 보기"
    >
      <Bell className={`h-6 w-6 ${dark ? "text-white" : "text-[#0B1D38]"}`} />
      <span className="absolute right-1 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F04452] px-1 text-[11px] leading-none text-white">
        3
      </span>
    </button>
  );
}

function NotificationPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;

  const items = [
    {
      title: "새 소식 1건",
      description: "오늘 도착한 어르신 소식을 확인할 수 있어요.",
      href: "#recent-records",
    },
    {
      title: "프로그램 일정",
      description: "이번 달 시설 프로그램 일정을 달력으로 확인해보세요.",
      href: "/guardian/portal/programs",
    },
    {
      title: "사진 업데이트",
      description: "받은 사진을 갤러리처럼 모아볼 수 있어요.",
      href: "/guardian/portal/photos",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/30 px-4 py-5 backdrop-blur-sm md:flex md:items-start md:justify-end md:px-8">
      <button type="button" className="absolute inset-0 cursor-default" onClick={onClose} aria-label="알림 닫기" />
      <section className="relative ml-auto w-full max-w-[420px] rounded-[14px] border border-[#C6D1DE] bg-white p-5 text-[#101A2E] shadow-[0_28px_80px_-36px_rgba(6,23,43,0.5)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[14px] text-[#23734F]" style={{ fontWeight: 850 }}>
              알림
            </p>
            <h2 className="mt-1 text-[24px] text-[#07162E]" style={{ fontWeight: 930 }}>
              확인할 소식이 있어요
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#D8E1EC] bg-white"
            aria-label="알림 닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <ul className="mt-5 space-y-3">
          {items.map((item) => (
            <li key={item.title}>
              <a
                href={item.href}
                onClick={onClose}
                className="flex items-center gap-3 rounded-[10px] border border-[#D8E1EC] bg-[#F8FAFC] px-4 py-3 transition hover:border-[#23734F] hover:bg-white"
              >
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#23734F]" />
                <span className="min-w-0">
                  <span className="block text-[16px] text-[#13233C]" style={{ fontWeight: 880 }}>
                    {item.title}
                  </span>
                  <span className="mt-1 block break-keep text-[13px] text-[#66758A]">{item.description}</span>
                </span>
                <ChevronRight className="ml-auto h-5 w-5 shrink-0 text-[#526072]" />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function ResidentSelector({
  residents,
  selectedResidentId,
  onSelect,
  dark = false,
}: {
  residents: GuardianPortalResident[];
  selectedResidentId: number | null;
  onSelect: (residentId: number) => void;
  dark?: boolean;
}) {
  if (residents.length <= 1) return null;

  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {residents.map((resident) => {
        const selected = resident.residentId === selectedResidentId;
        return (
          <button
            key={resident.residentId}
            type="button"
            onClick={() => onSelect(resident.residentId)}
            className={`h-9 shrink-0 rounded-full border px-4 text-[14px] transition ${
              selected
                ? dark
                  ? "border-white bg-white text-[#0A213D]"
                  : "border-[#3FA271] bg-[#3FA271] text-white"
                : dark
                  ? "border-white/20 bg-white/8 text-white"
                  : "border-[#D7E1EC] bg-white text-[#526072]"
            }`}
            style={{ fontWeight: 760 }}
          >
            {resident.residentName}
          </button>
        );
      })}
    </div>
  );
}

function ResidentSwitchBar({
  residents,
  selectedResident,
  selectedResidentId,
  onSelect,
}: {
  residents: GuardianPortalResident[];
  selectedResident: GuardianPortalResident | null;
  selectedResidentId: number | null;
  onSelect: (residentId: number) => void;
}) {
  return (
    <section className="py-3">
      <div className="flex flex-wrap items-center gap-2.5">
        {residents.length > 0 ? (
          residents.map((resident) => {
            const selected = resident.residentId === selectedResidentId;
            return (
              <button
                key={resident.residentId}
                type="button"
                onClick={() => onSelect(resident.residentId)}
                className={`min-h-[52px] rounded-[10px] border px-6 text-[16px] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23734F] ${
                  selected
                    ? "border-[#23734F] bg-[#23734F] text-white shadow-[0_14px_24px_-20px_rgba(35,115,79,0.8)]"
                    : "border-[#C7D1DE] bg-white text-[#2D3A4D] hover:border-[#23734F] hover:bg-[#F7FAF8]"
                }`}
                style={{ fontWeight: 820 }}
              >
                {resident.residentName}
                {resident.room ? <span className={selected ? "ml-2 text-white/80" : "ml-2 text-[#66758A]"}>{resident.room}</span> : null}
              </button>
            );
          })
        ) : (
          <span className="rounded-[9px] border border-dashed border-[#C7D1DE] bg-[#F8FAFC] px-4 py-3 text-[14px] text-[#596779]">
            연결된 어르신 정보를 불러오는 중입니다.
          </span>
        )}
      </div>
    </section>
  );
}

function MobileResidentPicker({
  residents,
  selectedResident,
  selectedResidentId,
  onSelect,
}: {
  residents: GuardianPortalResident[];
  selectedResident: GuardianPortalResident | null;
  selectedResidentId: number | null;
  onSelect: (residentId: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const canSelect = residents.length > 1;

  return (
    <section className="mt-3">
      <button
        type="button"
        onClick={() => {
          if (canSelect) setOpen((current) => !current);
        }}
        className="flex min-h-[74px] w-full items-center gap-3 rounded-[10px] border border-[#BFCBDA] bg-white px-4 text-left text-[#101A2E] shadow-[0_18px_38px_-30px_rgba(0,0,0,0.5)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BEE6CC]"
        aria-expanded={canSelect ? open : undefined}
        aria-label="어르신 선택"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[9px] bg-[#E1F1E8] text-[#23734F]">
          <UserRound className="h-7 w-7" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="mt-0.5 block truncate text-[22px] leading-tight text-[#07162E]" style={{ fontWeight: 900 }}>
            {selectedResident?.residentName ?? "어르신 선택"}
          </span>
          <span className="mt-0.5 block truncate text-[13px] text-[#6B7585]">
            {selectedResident?.room ?? "연결된 어르신 정보를 확인 중입니다"}
          </span>
        </span>
        {canSelect ? (
          <ChevronDown className={`h-5 w-5 shrink-0 text-[#526072] transition ${open ? "rotate-180" : ""}`} />
        ) : null}
      </button>

      {canSelect && open ? (
        <div className="mt-2 grid gap-2 rounded-[10px] border border-[#BFCBDA] bg-white p-2 text-[#101A2E] shadow-[0_18px_40px_-28px_rgba(0,0,0,0.55)]">
          {residents.map((resident) => {
            const selected = resident.residentId === selectedResidentId;
            return (
              <button
                key={resident.residentId}
                type="button"
                onClick={() => {
                  onSelect(resident.residentId);
                  setOpen(false);
                }}
                className={`flex min-h-[54px] items-center justify-between rounded-[9px] px-4 text-left transition ${
                  selected
                    ? "bg-[#23734F] text-white shadow-[0_12px_22px_-18px_rgba(35,115,79,0.85)]"
                    : "bg-[#F7FAFC] text-[#18253A] hover:bg-[#EDF5F0]"
                }`}
                style={{ fontWeight: selected ? 880 : 760 }}
              >
                <span className="text-[17px]">{resident.residentName}</span>
                {resident.room ? (
                  <span className={`text-[13px] ${selected ? "text-white/78" : "text-[#66758A]"}`}>
                    {resident.room}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}

function DesktopActionCard({
  icon: Icon,
  title,
  description,
  href,
  onClick,
  tone,
}: {
  icon: IconType;
  title: string;
  description: string;
  href?: string;
  onClick?: () => void;
  tone: "green" | "gold" | "blue";
}) {
  const toneClass = {
    green: {
      card: "border-[#AFCFBE] bg-[#F6FBF8]",
      icon: "bg-[#D6EEE1] text-[#23734F]",
      arrow: "bg-[#23734F] text-white",
    },
    gold: {
      card: "border-[#E2C675] bg-[#FFFBEC]",
      icon: "bg-[#FFE9A8] text-[#8A6506]",
      arrow: "bg-[#B88400] text-white",
    },
    blue: {
      card: "border-[#B9CAE2] bg-[#F6FAFF]",
      icon: "bg-[#D8E7F8] text-[#1D67A8]",
      arrow: "bg-[#1D67A8] text-white",
    },
  }[tone];

  const cardClassName = `group grid min-h-[132px] grid-cols-[76px_1fr_42px] items-center gap-5 rounded-[8px] border p-6 text-left shadow-none transition hover:-translate-y-0.5 hover:shadow-[0_18px_42px_-38px_rgba(20,35,58,0.42)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23734F] ${toneClass.card}`;
  const content = (
    <>
      <span className={`flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-[10px] ${toneClass.icon}`}>
        <Icon className="h-9 w-9" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[21px] text-[#101A2E]" style={{ fontWeight: 860 }}>
          {title}
        </span>
        <span className="mt-2 block break-keep text-[15px] leading-relaxed text-[#4C5870]">
          {description}
        </span>
      </span>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition group-hover:translate-x-1 ${toneClass.arrow}`}>
        <ChevronRight className="h-5 w-5" />
      </span>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cardClassName}>
        {content}
      </button>
    );
  }

  return (
    <a href={href} className={cardClassName}>
      {content}
    </a>
  );
}

function MobileFeatureCard({
  id,
  icon: Icon,
  title,
  description,
  href,
  tone,
}: {
  id?: string;
  icon: IconType;
  title: string;
  description: string;
  href: string;
  tone: "green" | "gold" | "blue" | "purple";
}) {
  const toneClass = {
    green: "bg-[#E2F6EC] text-[#3FA271]",
    gold: "bg-[#FFF1CD] text-[#A47708]",
    blue: "bg-[#E2EEFC] text-[#2F7DC1]",
    purple: "bg-[#EEE7FF] text-[#7C5AC7]",
  }[tone];

  return (
    <a
      id={id}
      href={href}
      className="flex min-h-[164px] flex-col items-center justify-center rounded-[12px] border border-[#C6D1DE] bg-white px-3 text-center shadow-[0_16px_42px_-32px_rgba(0,0,0,0.45)]"
    >
      <span className={`flex h-[74px] w-[74px] items-center justify-center rounded-full ${toneClass}`}>
        <Icon className="h-9 w-9" />
      </span>
      <span className="mt-5 text-[21px] leading-tight text-[#101A2E]" style={{ fontWeight: 860 }}>
        {title}
      </span>
      <span className="mt-2 text-[14px] text-[#526072]">{description}</span>
    </a>
  );
}

function RecentRecords({
  details,
  selectedResident,
  detailState,
  detailError,
  emptyTextClass = "bg-white",
}: {
  details: GuardianPortalDetailSummary[];
  selectedResident: GuardianPortalResident | null;
  detailState: DetailLoadState;
  detailError: string;
  emptyTextClass?: string;
}) {
  if (detailState === "loading") {
    return (
      <p className={`rounded-[12px] border border-[#E0E6EE] p-5 text-[15px] text-[#526072] ${emptyTextClass}`}>
        {UI_TEXT.loading}
      </p>
    );
  }

  if (detailState === "error") {
    return (
      <p className="rounded-[12px] border border-[#F5C7C7] bg-[#FFF5F5] p-5 text-[15px] text-[#C03434]">
        {detailError}
      </p>
    );
  }

  if (!selectedResident) {
    return (
      <p className={`rounded-[12px] border border-[#E0E6EE] p-5 text-[15px] text-[#526072] ${emptyTextClass}`}>
        {UI_TEXT.emptyResidents}
      </p>
    );
  }

  if (details.length === 0) {
    return (
      <p className={`rounded-[12px] border border-[#E0E6EE] p-5 text-[15px] text-[#526072] ${emptyTextClass}`}>
        {UI_TEXT.emptyDetails}
      </p>
    );
  }

  return (
    <ul className="space-y-0">
      {details.slice(0, 4).map((detail, index) => {
        const meta = recentRecordMeta[index % recentRecordMeta.length];
        const Icon = meta.icon;
        const date = formatRecordDate(detail.recordDate);
        const href = buildDetailHref(selectedResident, detail);
        const iconTone = {
          green: "bg-[#E4F5EC] text-[#3FA271]",
          pink: "bg-[#FDE8EF] text-[#E65374]",
          purple: "bg-[#EEE7FF] text-[#7C5AC7]",
          blue: "bg-[#E2EEFC] text-[#2F7DC1]",
        }[meta.tone];

        return (
          <li key={detail.detailId} className="border-b border-[#E3E8EF] last:border-b-0">
            <a
              href={href}
              className="grid min-h-[72px] grid-cols-[96px_54px_1fr_auto] items-center gap-3 px-4 py-3 transition hover:bg-[#F7FAFC] max-sm:grid-cols-[92px_46px_1fr] max-sm:px-3"
            >
              <span className="text-center text-[15px] leading-tight text-[#13233C]" style={{ fontWeight: 820 }}>
                {date.display}
              </span>
              <span className={`flex h-11 w-11 items-center justify-center rounded-full ${iconTone}`}>
                <Icon className="h-6 w-6" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[16px] text-[#101A2E]" style={{ fontWeight: 820 }}>
                  {meta.title}
                </span>
                <span className="mt-1 block truncate text-[13px] text-[#526072]">
                  {meta.description}
                </span>
              </span>
              <span
                className="inline-flex h-10 items-center gap-1 rounded-[9px] border border-[#DCE3EC] bg-white px-4 text-[14px] text-[#13233C] max-sm:hidden"
                style={{ fontWeight: 800 }}
              >
                자세히 보기
                <ChevronRight className="h-4 w-4" />
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function ProgramCalendarPanel() {
  const [monthValue, setMonthValue] = useState(getMonthInputValue());
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => Number(monthValue.split("-")[0]));
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return `${getMonthInputValue(today)}-${String(today.getDate()).padStart(2, "0")}`;
  });
  const days = getMonthCalendarDays(monthValue);
  const selectedMonthNumber = Number(monthValue.split("-")[1]);
  const years = Array.from({ length: 5 }, (_, index) => pickerYear - 2 + index);
  const selectMonth = (year: number, month: number) => {
    const nextMonth = `${year}-${String(month).padStart(2, "0")}`;
    setMonthValue(nextMonth);
    setSelectedDate(`${nextMonth}-01`);
    setPickerYear(year);
    setMonthPickerOpen(false);
  };

  return (
    <section className="rounded-[12px] border border-[#C6D1DE] bg-white p-5 shadow-[0_18px_44px_-38px_rgba(15,34,62,0.4)]">
      <div className="flex items-start justify-between gap-4">
        <div className="relative">
          <p className="text-[13px] text-[#596779]" style={{ fontWeight: 760 }}>
            프로그램 일정
          </p>
          <button
            type="button"
            onClick={() => {
              setPickerYear(Number(monthValue.split("-")[0]));
              setMonthPickerOpen((open) => !open);
            }}
            className="mt-1 inline-flex items-center gap-2 rounded-[8px] pr-2 text-left text-[22px] text-[#0B1D38] transition hover:text-[#23734F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23734F]"
            style={{ fontWeight: 900 }}
            aria-expanded={monthPickerOpen}
          >
            {formatMonthTitle(monthValue)}
            <ChevronDown className={`h-5 w-5 transition ${monthPickerOpen ? "rotate-180" : ""}`} />
          </button>
          {monthPickerOpen ? (
            <div className="absolute left-0 top-[64px] z-20 w-[232px] rounded-[10px] border border-[#BFCBDD] bg-white p-3 shadow-[0_22px_48px_-28px_rgba(15,34,62,0.42)]">
              <div className="grid grid-cols-[76px_1fr] gap-3">
                <div className="max-h-[142px] overflow-y-auto rounded-[8px] border border-[#E1E7EF] bg-[#F8FAFC]">
                  {years.map((year) => (
                    <button
                      key={year}
                      type="button"
                      onClick={() => setPickerYear(year)}
                      className={`block h-8 w-full px-3 text-left text-[13px] transition ${
                        year === pickerYear ? "bg-[#E5F2EB] text-[#123D2B]" : "text-[#27364A] hover:bg-white"
                      }`}
                      style={{ fontWeight: year === pickerYear ? 850 : 700 }}
                    >
                      {year}
                    </button>
                  ))}
                </div>
                <div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => {
                      const selected = pickerYear === Number(monthValue.split("-")[0]) && month === selectedMonthNumber;
                      return (
                        <button
                          key={month}
                          type="button"
                          onClick={() => selectMonth(pickerYear, month)}
                          className={`h-8 rounded-[7px] text-[13px] transition ${
                            selected ? "bg-[#23734F] text-white" : "text-[#17233C] hover:bg-[#EFF7F3]"
                          }`}
                          style={{ fontWeight: selected ? 900 : 760 }}
                        >
                          {month}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[12px]">
                    <button
                      type="button"
                      onClick={() => selectMonth(new Date().getFullYear(), new Date().getMonth() + 1)}
                      className="text-[#23734F]"
                      style={{ fontWeight: 820 }}
                    >
                      이번 달
                    </button>
                    <button
                      type="button"
                      onClick={() => setMonthPickerOpen(false)}
                      className="text-[#66758A]"
                      style={{ fontWeight: 760 }}
                    >
                      닫기
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
        <a
          href="/guardian/portal/programs"
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-[8px] bg-[#0B1D38] px-4 text-[14px] text-white"
          style={{ fontWeight: 820 }}
        >
          전체보기
        </a>
      </div>

      <div className="mt-5 grid grid-cols-7 border-l border-t border-[#DDE5EE] text-center text-[12px] text-[#596779]">
        {["일", "월", "화", "수", "목", "금", "토"].map((label, index) => (
          <div
            key={label}
            className={`border-b border-r border-[#DDE5EE] bg-[#F3F6FA] py-2 ${
              index === 0 ? "text-[#E04444]" : index === 6 ? "text-[#2D68D8]" : "text-[#596779]"
            }`}
            style={{ fontWeight: 820 }}
          >
            {label}
          </div>
        ))}
        {days.map((day, index) => {
          const selected = day.date === selectedDate;
          const weekdayIndex = index % 7;
          const dateColor = weekdayIndex === 0 ? "text-[#E04444]" : weekdayIndex === 6 ? "text-[#2D68D8]" : "text-[#13233C]";
          return (
            <button
              key={`${day.date || "empty"}-${index}`}
              type="button"
              disabled={!day.currentMonth}
              onClick={() => {
                if (day.date) setSelectedDate(day.date);
              }}
              className={`relative min-h-14 border-b border-r border-[#DDE5EE] text-left text-[13px] transition ${
                day.currentMonth ? "bg-white text-[#13233C] hover:bg-[#EFF7F3]" : "bg-[#F8FAFC] text-transparent"
              } ${selected ? "bg-[#E2F1E8] text-[#123D2B]" : ""}`}
              style={{ fontWeight: selected ? 900 : 760 }}
            >
              {day.currentMonth ? (
                <span className={`absolute left-2 top-2 leading-none ${dateColor}`}>
                  {day.day}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mt-5 rounded-[10px] border border-[#DDE5EE] bg-[#F8FAFC] p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[15px] text-[#13233C]" style={{ fontWeight: 850 }}>
            {formatSelectedDate(selectedDate)}
          </p>
          <span className="rounded-[8px] bg-[#E2F1E8] px-3 py-1 text-[12px] text-[#23734F]" style={{ fontWeight: 820 }}>
            선택됨
          </span>
        </div>
        <div className="mt-3 rounded-[8px] border border-dashed border-[#C6D1DE] bg-white px-3 py-4 text-[13px] text-[#66758A]">
          선택한 날짜에 등록된 프로그램 일정이 없습니다.
        </div>
      </div>
    </section>
  );
}

function ComingSoonModal({
  feature,
  onClose,
}: {
  feature: ComingSoonFeature | null;
  onClose: () => void;
}) {
  if (!feature) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07162E]/45 px-4 backdrop-blur-sm">
      <div className="w-full max-w-[380px] rounded-[16px] border border-[#D6DEE8] bg-white p-6 text-center shadow-[0_30px_90px_-45px_rgba(0,0,0,0.6)]">
        <button
          type="button"
          onClick={onClose}
          className="ml-auto flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#DDE5EE] text-[#526072]"
          aria-label="닫기"
        >
          <X className="h-5 w-5" />
        </button>
        <img src="/icons/hangyeol-bow.png" alt="" className="mx-auto mt-1 h-24 w-24 object-contain" />
        <h2 className="mt-3 text-[22px] text-[#0B1D38]" style={{ fontWeight: 900 }}>
          아직 개발중인 기능입니다
        </h2>
        <p className="mt-2 break-keep text-[15px] leading-relaxed text-[#526072]">
          {feature} 기능은 더 편하게 이용하실 수 있도록 준비하고 있어요.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 h-11 w-full rounded-[9px] bg-[#23734F] text-[15px] text-white"
          style={{ fontWeight: 850 }}
        >
          확인
        </button>
      </div>
    </div>
  );
}

function HeroStatCards({
  selectedResident,
  selectedDetails,
}: {
  selectedResident: GuardianPortalResident | null;
  selectedDetails: GuardianPortalDetailSummary[];
}) {
  return (
    <div className="mt-7 grid max-w-[670px] grid-cols-3 gap-4">
      <div className="flex min-h-[82px] items-center gap-3 rounded-[10px] border border-[#D9E2EC] bg-white px-5 shadow-[0_16px_30px_-28px_rgba(21,40,70,0.48)]">
        <CalendarDays className="h-8 w-8 text-[#3FA271]" />
        <span>
          <span className="block text-[16px] text-[#13233C]" style={{ fontWeight: 850 }}>
            {formatToday()}
          </span>
          <span className="mt-1 block text-[13px] text-[#657185]">오늘 날짜</span>
        </span>
      </div>
      <div className="flex min-h-[82px] items-center gap-3 rounded-[10px] border border-[#D9E2EC] bg-white px-5 shadow-[0_16px_30px_-28px_rgba(21,40,70,0.48)]">
        <Megaphone className="h-8 w-8 text-[#F2B740]" />
        <span>
          <span className="block text-[16px] text-[#13233C]" style={{ fontWeight: 850 }}>
            새 소식 {selectedDetails.length}건
          </span>
          <span className="mt-1 block text-[13px] text-[#657185]">도착한 기록</span>
        </span>
      </div>
      <div className="flex min-h-[82px] items-center gap-3 rounded-[10px] border border-[#D9E2EC] bg-white px-5 shadow-[0_16px_30px_-28px_rgba(21,40,70,0.48)]">
        <UserRound className="h-8 w-8 text-[#3FA271]" />
        <span>
          <span className="block truncate text-[16px] text-[#13233C]" style={{ fontWeight: 850 }}>
            {selectedResident?.residentName ?? "어르신"}
          </span>
          <span className="mt-1 block text-[13px] text-[#657185]">
            {selectedResident?.room ?? "연결 어르신"}
          </span>
        </span>
      </div>
    </div>
  );
}

function HeroMascotVisual() {
  return (
    <div className="relative h-[270px] w-[420px]" aria-hidden="true">
      <div className="absolute left-0 top-10 rounded-[12px] border border-[#C4DCCF] bg-white/90 px-7 py-5 text-center text-[16px] text-[#23734F] shadow-[0_18px_44px_-32px_rgba(28,60,42,0.4)]" style={{ fontWeight: 850 }}>
        안녕하세요!
        <br />
        한결이에요
      </div>
      <Heart className="absolute right-10 top-20 h-7 w-7 fill-[#A8D4BA] text-[#A8D4BA]" />
      <Heart className="absolute right-0 bottom-6 h-6 w-6 fill-[#A8D4BA] text-[#A8D4BA]" />
      <img
        src="/icons/hangyeol-app.png"
        alt=""
        className="absolute bottom-0 right-10 h-[260px] w-[260px] object-contain drop-shadow-[0_24px_38px_rgba(17,44,35,0.16)]"
      />
    </div>
  );
}

function HeroCarousel({
  guardianLabel,
  selectedResident,
  selectedDetails,
}: {
  guardianLabel: string;
  selectedResident: GuardianPortalResident | null;
  selectedDetails: GuardianPortalDetailSummary[];
}) {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setActiveSlide((current) => (current + 1) % 3);
    }, HERO_ROTATE_MS);

    return () => window.clearTimeout(timer);
  }, [activeSlide]);

  const slides = useMemo(
    () => [
      {
        eyebrow: `${guardianLabel},`,
        title: "오늘의 어르신 소식이 도착했어요!",
        description: "어르신의 건강과 일상을 정성껏 기록하여 알려드립니다.",
        background: "bg-[linear-gradient(100deg,#F7FCF9_0%,#F2F8F4_52%,#E5F2EA_100%)]",
        visual: "mascot" as const,
      },
      {
        background: "bg-white",
        visual: "blank" as const,
      },
      {
        background: "bg-white",
        visual: "blank" as const,
      },
    ],
    [guardianLabel],
  );

  const slide = slides[activeSlide] ?? slides[0];

  return (
    <section
      className={`relative h-[390px] overflow-hidden rounded-[12px] border px-12 py-12 shadow-[0_20px_60px_-48px_rgba(15,34,62,0.42)] ${
        slide.visual === "mascot" ? "border-[#B8D8C6]" : "border-[#C6D1DE]"
      } ${slide.background}`}
      aria-roledescription="carousel"
      aria-label="보호자 포털 안내 배너"
    >
      <div className="absolute left-1/2 top-4 z-20 flex -translate-x-1/2 gap-2" aria-label="배너 선택">
        {slides.map((item, index) => {
          const selected = index === activeSlide;
          return (
            <button
              key={`hero-slide-${index}`}
              type="button"
              onClick={() => setActiveSlide(index)}
              className={`h-8 min-w-8 rounded-full border px-2 text-[13px] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23734F] ${
                selected
                  ? "scale-105 border-[#0B1D38] bg-[#0B1D38] text-white shadow-[0_10px_22px_-16px_rgba(11,29,56,0.9)]"
                  : "border-[#D5DEE9] bg-white text-[#66758A] hover:border-[#23734F] hover:text-[#23734F]"
              }`}
              style={{ fontWeight: selected ? 900 : 780 }}
              aria-label={`${index + 1}번 배너 보기`}
              aria-pressed={selected}
            >
              {index + 1}
            </button>
          );
        })}
      </div>

      {slide.visual === "mascot" ? (
        <>
          <div className="relative z-10 flex h-full items-center justify-between gap-12">
            <div key={activeSlide} className="max-w-[760px] pb-2">
              <p className="flex items-center gap-2 text-[18px] text-[#16233B]" style={{ fontWeight: 850 }}>
                <Leaf className="h-5 w-5 text-[#23734F]" />
                {slide.eyebrow}
              </p>
              <h1 className="mt-3 break-keep text-[52px] leading-tight text-[#07162E]" style={{ fontWeight: 930 }}>
                {slide.title}
              </h1>
              <p className="mt-3 text-[19px] text-[#354258]">
                {slide.description}
              </p>

              <HeroStatCards selectedResident={selectedResident} selectedDetails={selectedDetails} />
            </div>
            <HeroMascotVisual />
          </div>
        </>
      ) : null}
    </section>
  );
}

function MobileHeroCarousel({
  guardianLabel,
  onTodayClick,
}: {
  guardianLabel: string;
  onTodayClick: () => void;
}) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const slides = [0, 1, 2] as const;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, HERO_ROTATE_MS);

    return () => window.clearTimeout(timer);
  }, [activeSlide, slides.length]);

  const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
    setTouchStartX(event.touches[0]?.clientX ?? null);
  };

  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    if (touchStartX === null) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartX;
    const deltaX = endX - touchStartX;
    setTouchStartX(null);

    if (Math.abs(deltaX) < 42) return;
    setActiveSlide((current) => {
      if (deltaX < 0) return (current + 1) % slides.length;
      return (current - 1 + slides.length) % slides.length;
    });
  };

  return (
    <section
      className="mt-3 overflow-hidden rounded-[12px]"
      aria-roledescription="carousel"
      aria-label="보호자 모바일 안내 배너"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${activeSlide * 100}%)` }}
      >
        <article className="relative min-h-[240px] w-full shrink-0 overflow-hidden rounded-[12px] border border-[#B8D8C6] bg-[linear-gradient(125deg,#FBFFFC_0%,#F8FFF9_58%,#ECF8F1_100%)] px-5 pb-5 pt-6 text-[#101A2E]">
          <div className="relative z-10 max-w-[210px]">
            <p className="text-[16px] text-[#3F8B61]" style={{ fontWeight: 760 }}>
              {guardianLabel},
            </p>
            <h1 className="mt-2 break-keep text-[28px] leading-tight" style={{ fontWeight: 930 }}>
              오늘의 어르신
              <br />
              소식이 도착했어요!
            </h1>
            <button
              type="button"
              onClick={onTodayClick}
              className="mt-8 inline-flex h-[52px] items-center gap-3 rounded-[12px] bg-[#43A873] px-5 text-[18px] text-white shadow-[0_16px_30px_-22px_rgba(34,126,80,0.7)]"
              style={{ fontWeight: 850 }}
            >
              오늘 기록 보기
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <Heart className="absolute right-6 top-9 h-5 w-5 fill-[#B8DDC7] text-[#B8DDC7]" />
          <Heart className="absolute right-36 bottom-20 h-4 w-4 fill-[#B8DDC7] text-[#B8DDC7]" />
          <img
            src="/icons/hangyeol-app.png"
            alt=""
            className="absolute bottom-8 right-2 h-[160px] w-[160px] object-contain drop-shadow-[0_18px_30px_rgba(17,44,35,0.18)]"
          />
        </article>

        {[1, 2].map((slideIndex) => (
          <article
            key={slideIndex}
            className="min-h-[240px] w-full shrink-0 rounded-[12px] border border-[#C6D1DE] bg-white"
            aria-label={`${slideIndex + 1}번 배너`}
          />
        ))}
      </div>

      <div className="mt-2 flex justify-center gap-1.5">
        {slides.map((slideIndex) => (
          <button
            key={slideIndex}
            type="button"
            onClick={() => setActiveSlide(slideIndex)}
            className={`h-1.5 rounded-full transition-all ${
              activeSlide === slideIndex ? "w-5 bg-white" : "w-1.5 bg-white/35"
            }`}
            aria-label={`${slideIndex + 1}번 배너 보기`}
            aria-pressed={activeSlide === slideIndex}
          />
        ))}
      </div>
    </section>
  );
}

function GuardianPortalDesktop({
  guardianName,
  residents,
  selectedResident,
  selectedResidentId,
  selectedDetails,
  detailState,
  detailError,
  onSelectResident,
  onOpenComingSoon,
}: {
  guardianName: string;
  residents: GuardianPortalResident[];
  selectedResident: GuardianPortalResident | null;
  selectedResidentId: number | null;
  selectedDetails: GuardianPortalDetailSummary[];
  detailState: DetailLoadState;
  detailError: string;
  onSelectResident: (residentId: number) => void;
  onOpenComingSoon: (feature: ComingSoonFeature) => void;
}) {
  const recordsHref = "/guardian/portal/records";
  const photosHref = "/guardian/portal/photos";
  const todayDetail = selectedDetails.find((detail) => detail.recordDate === getTodayRecordDate()) ?? null;
  const insightHref = "/guardian/portal/insights";
  const supportHref = "/guardian/portal/support";
  const guardianLabel = getGuardianLabel(guardianName);
  const { notice, showNotice } = useTemporaryNotice();
  const [notificationOpen, setNotificationOpen] = useState(false);
  const handleTodayRecordClick = () => {
    if (selectedResident && todayDetail) {
      window.location.href = buildDetailHref(selectedResident, todayDetail);
      return;
    }
    showNotice("오늘 발송된 기록이 아직 없습니다.");
  };

  return (
    <div className="hidden min-h-[var(--app-vh)] bg-white text-[#101A2E] md:block">
      <TodayRecordNotice message={notice} />
      <header className="sticky top-0 z-30 border-b border-[#C8D3DF] bg-white">
        <div className="mx-auto flex min-h-[82px] w-full max-w-[1600px] items-center px-8 min-[1800px]:px-0">
          <a href="/guardian/portal" className="flex items-center gap-3">
            <LogoMark />
            <span className="text-[26px] text-[#0C1E39]" style={{ fontWeight: 900 }}>
              {BRAND_NAME}
            </span>
          </a>

          <nav className="ml-auto flex h-[82px] items-center gap-8 whitespace-nowrap text-[16px] text-[#17233C]" style={{ fontWeight: 820 }}>
            <a href="/guardian/portal" className="flex h-full items-center gap-2 border-b-[3px] border-[#23734F] text-[#17233C]">
              <Home className="h-5 w-5 text-[#39A36E]" />
              홈
            </a>
            <a href={recordsHref} className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-[#5A6880]" />
              기록
            </a>
            <a href="/guardian/portal/programs" className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-[#5A6880]" />
              프로그램 일정
            </a>
            <a href={insightHref} className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#5A6880]" />
              변화 리포트
            </a>
          </nav>

          <div className="ml-8 flex items-center gap-5">
            <NotificationBell onClick={() => setNotificationOpen(true)} />
            <a href="/guardian/portal/mypage" className="flex items-center gap-2 text-[15px] text-[#17233C]" style={{ fontWeight: 820 }}>
              {guardianName || "보호자"}님
              <ChevronDown className="h-4 w-4" />
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1600px] space-y-6 px-8 py-5 min-[1800px]:px-0">
        <ResidentSwitchBar
          residents={residents}
          selectedResident={selectedResident}
          selectedResidentId={selectedResidentId}
          onSelect={onSelectResident}
        />

        <HeroCarousel guardianLabel={guardianLabel} selectedResident={selectedResident} selectedDetails={selectedDetails} />

        <section className="grid grid-cols-3 gap-6">
            <DesktopActionCard
              icon={ClipboardList}
              title="오늘 기록 보기"
              description={todayDetail ? "오늘의 식사, 활동, 건강 등 어르신의 소식을 확인하세요." : "오늘 도착한 소식이 없으면 기록 보기에서 지난 기록을 확인하세요."}
              onClick={handleTodayRecordClick}
              tone="green"
            />
            <DesktopActionCard
              icon={ImageIcon}
              title="사진 모아보기"
              description="지금까지 받은 사진들을 한 곳에서 확인합니다."
              href={photosHref}
              tone="gold"
            />
            <DesktopActionCard
              icon={Phone}
              title="전화 문의"
              description="궁금한 점은 시설로 바로 문의해주세요."
              href={supportHref}
              tone="blue"
            />
        </section>

        <section className="grid gap-6 min-[1280px]:grid-cols-[minmax(0,1fr)_430px]">
            <section id="recent-records" className="rounded-[12px] border border-[#C6D1DE] bg-white p-5 shadow-[0_18px_44px_-38px_rgba(15,34,62,0.4)]">
              <div className="mb-4 flex items-center justify-between px-1">
                <h2 className="flex items-center gap-2 text-[20px] text-[#13233C]" style={{ fontWeight: 900 }}>
                  <CalendarDays className="h-5 w-5 text-[#23734F]" />
                  최근 기록
                </h2>
                <a href={recordsHref} className="flex items-center gap-1 text-[14px] text-[#17233C]" style={{ fontWeight: 780 }}>
                  전체 보기
                  <ChevronRight className="h-4 w-4" />
                </a>
              </div>
              <div className="overflow-hidden rounded-[14px] border border-[#E4E9F0]">
                <RecentRecords
                  details={selectedDetails}
                  selectedResident={selectedResident}
                  detailState={detailState}
                  detailError={detailError}
                />
              </div>
            </section>

            <ProgramCalendarPanel />
          </section>

          <section id="support" className="rounded-[12px] bg-[#071D36] p-5 text-white shadow-[0_20px_48px_-34px_rgba(5,18,35,0.75)]">
            <div className="grid grid-cols-4 divide-x divide-white/15">
              <a href={supportHref} className="flex items-center justify-center gap-4 px-5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] bg-white/14">
                  <Phone className="h-8 w-8 text-white" />
                </span>
                <span>
                  <span className="block text-[17px]" style={{ fontWeight: 880 }}>
                    전화 문의
                  </span>
                  <span className="mt-1 block text-[13px] text-white/80">시설로 바로 문의하기</span>
                </span>
              </a>
              {[
                { icon: CalendarDays, title: "방문 예약", description: "준비 중", feature: "방문 예약" as const },
                { icon: MessageCircle, title: "1:1 문의", description: "준비 중", feature: "1:1 문의" as const },
                { icon: Heart, title: "즐겨찾기", description: "준비 중", feature: "즐겨찾기" as const },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => onOpenComingSoon(item.feature)}
                    className="flex items-center justify-center gap-4 px-5 text-left transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] bg-white/14">
                      <Icon className="h-8 w-8 text-white" />
                    </span>
                    <span>
                      <span className="block text-[17px]" style={{ fontWeight: 880 }}>
                        {item.title}
                      </span>
                      <span className="mt-1 block text-[13px] text-white/80">{item.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
      </main>
      <NotificationPanel open={notificationOpen} onClose={() => setNotificationOpen(false)} />
    </div>
  );
}

function GuardianPortalMobile({
  guardianName,
  residents,
  selectedResident,
  selectedResidentId,
  selectedDetails,
  detailState,
  detailError,
  onSelectResident,
}: {
  guardianName: string;
  residents: GuardianPortalResident[];
  selectedResident: GuardianPortalResident | null;
  selectedResidentId: number | null;
  selectedDetails: GuardianPortalDetailSummary[];
  detailState: DetailLoadState;
  detailError: string;
  onSelectResident: (residentId: number) => void;
}) {
  const recordsHref = "/guardian/portal/records";
  const photosHref = "/guardian/portal/photos";
  const todayDetail = selectedDetails.find((detail) => detail.recordDate === getTodayRecordDate()) ?? null;
  const insightHref = "/guardian/portal/insights";
  const supportHref = "/guardian/portal/support";
  const guardianLabel = getGuardianLabel(guardianName);
  const { notice, showNotice } = useTemporaryNotice();
  const [notificationOpen, setNotificationOpen] = useState(false);
  const handleTodayRecordClick = () => {
    if (selectedResident && todayDetail) {
      window.location.href = buildDetailHref(selectedResident, todayDetail);
      return;
    }
    showNotice("오늘 발송된 기록이 아직 없습니다.");
  };

  return (
    <div className="min-h-[var(--app-vh)] bg-[#071D36] text-white md:hidden">
      <TodayRecordNotice message={notice} />
      <main className="mx-auto min-h-[var(--app-vh)] w-full max-w-[430px] px-4 pb-28 pt-5">
        <header className="flex h-12 items-center justify-between">
          <a href="/guardian/portal" className="flex items-center gap-2">
            <LogoMark dark />
            <span className="text-[24px]" style={{ fontWeight: 900 }}>
              {BRAND_NAME}
            </span>
          </a>
          <div className="flex items-center gap-2">
            <NotificationBell dark onClick={() => setNotificationOpen(true)} />
          </div>
        </header>

        <MobileResidentPicker
          residents={residents}
          selectedResident={selectedResident}
          selectedResidentId={selectedResidentId}
          onSelect={onSelectResident}
        />

        <section className="mt-3 overflow-hidden rounded-[12px] border border-[#C6D1DE] bg-white text-[#101A2E]">
          <button type="button" onClick={handleTodayRecordClick} className="flex min-h-[62px] w-full items-center gap-3 px-5 text-left">
            <Megaphone className="h-6 w-6 text-[#5267A6]" />
            <span className="text-[18px]" style={{ fontWeight: 850 }}>
              알림
            </span>
            <span className="ml-auto text-[15px] text-[#344054]">
              {todayDetail ? "오늘 소식이 도착했어요" : "오늘 소식은 아직 없어요"}
            </span>
            <ChevronRight className="h-5 w-5 text-[#526072]" />
          </button>
        </section>

        <MobileHeroCarousel guardianLabel={guardianLabel} onTodayClick={handleTodayRecordClick} />

        <section className="mt-3 grid grid-cols-2 gap-2">
          <MobileFeatureCard icon={FileText} title="변화 리포트" description="주간 · 월간 흐름" href={insightHref} tone="green" />
          <MobileFeatureCard icon={ImageIcon} title="사진 확인" description="받은 사진 모아보기" href={photosHref} tone="gold" />
          <MobileFeatureCard icon={Phone} title="전화 문의" description="바로 전화하기" href={supportHref} tone="blue" />
          <MobileFeatureCard icon={FileText} title="기록 보기" description="지난 기록 확인" href={recordsHref} tone="purple" />
        </section>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[430px] border-t border-white/10 bg-[#071D36]/95 px-5 pb-4 pt-3 backdrop-blur">
        <div className="grid grid-cols-3 text-center text-[12px] text-white">
          {[
            { icon: Home, label: "홈", href: "/guardian/portal", active: true },
            { icon: CalendarDays, label: "일정", href: "/guardian/portal/programs" },
            { icon: UserRound, label: "마이", href: "/guardian/portal/mypage" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <a key={item.label} href={item.href} className="flex flex-col items-center gap-1">
                <Icon className={`h-7 w-7 ${item.active ? "fill-[#BEE6CC] text-[#BEE6CC]" : "text-white/78"}`} />
                <span style={{ fontWeight: item.active ? 820 : 700 }}>{item.label}</span>
              </a>
            );
          })}
        </div>
      </nav>
      <NotificationPanel open={notificationOpen} onClose={() => setNotificationOpen(false)} />
    </div>
  );
}

export function GuardianPortalPage() {
  const [guardianName, setGuardianName] = useState("보호자");
  const [residents, setResidents] = useState<GuardianPortalResident[]>([]);
  const [selectedResidentId, setSelectedResidentId] = useState<number | null>(null);
  const [detailState, setDetailState] = useState<DetailLoadState>("idle");
  const [detailError, setDetailError] = useState("");
  const [detailsByResidentId, setDetailsByResidentId] = useState<Record<number, GuardianPortalDetailSummary[]>>({});
  const [comingSoonFeature, setComingSoonFeature] = useState<ComingSoonFeature | null>(null);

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
    setDetailState("loading");
    setDetailError("");

    listGuardianPortalResidents()
      .then((response) => {
        if (cancelled) return;
        setResidents(response.residents);
        if (response.residents.length > 0) {
          setSelectedResidentId(response.residents[0].residentId);
          setDetailState("idle");
        } else {
          setDetailState("ready");
        }
      })
      .catch(() => {
        if (cancelled) return;
        setDetailState("error");
        setDetailError(UI_TEXT.errResidents);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (selectedResidentId === null) return;
    if (detailsByResidentId[selectedResidentId]) return;

    let cancelled = false;
    setDetailState("loading");
    setDetailError("");

    listGuardianPortalDetails(selectedResidentId)
      .then((response) => {
        if (cancelled) return;
        setDetailsByResidentId((current) => ({
          ...current,
          [selectedResidentId]: response.details,
        }));
        setDetailState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setDetailState("error");
        setDetailError(UI_TEXT.errDetails);
      });

    return () => {
      cancelled = true;
    };
  }, [detailsByResidentId, selectedResidentId]);

  const selectedResident = useMemo(
    () => residents.find((resident) => resident.residentId === selectedResidentId) ?? null,
    [residents, selectedResidentId],
  );

  const selectedDetails = useMemo(() => {
    if (selectedResidentId === null) return [];
    return sortDetails(detailsByResidentId[selectedResidentId] ?? []);
  }, [detailsByResidentId, selectedResidentId]);

  return (
    <>
      <GuardianPortalDesktop
        guardianName={guardianName}
        residents={residents}
        selectedResident={selectedResident}
        selectedResidentId={selectedResidentId}
        selectedDetails={selectedDetails}
        detailState={detailState}
        detailError={detailError}
        onSelectResident={setSelectedResidentId}
        onOpenComingSoon={setComingSoonFeature}
      />
      <GuardianPortalMobile
        guardianName={guardianName}
        residents={residents}
        selectedResident={selectedResident}
        selectedResidentId={selectedResidentId}
        selectedDetails={selectedDetails}
        detailState={detailState}
        detailError={detailError}
        onSelectResident={setSelectedResidentId}
      />
      <ComingSoonModal feature={comingSoonFeature} onClose={() => setComingSoonFeature(null)} />
    </>
  );
}
