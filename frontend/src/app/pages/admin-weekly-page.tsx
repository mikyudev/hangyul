import { useState } from "react";
import {
  CalendarDays,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  ImageIcon,
  Send,
  Sparkles,
} from "lucide-react";
import { DashboardHeader } from "../components/admin-dashboard/dashboard-header";

type WeeklyResidentStatus = "ready" | "draft" | "sent";

type WeeklyResident = {
  id: string;
  name: string;
  room: string;
  grade: string;
  photoCount: number;
  highlights: string[];
  programs: string[];
  noteCount: number;
  status: WeeklyResidentStatus;
  link?: string;
};

const weekResidents: WeeklyResident[] = [
  {
    id: "w-001",
    name: "고길동",
    room: "호랑이",
    grade: "1등급",
    photoCount: 4,
    highlights: ["식사·프로그램 참여 안정", "온열치료 후 컨디션 호전"],
    programs: ["실버팔팔뇌체조", "1000화투놀이"],
    noteCount: 5,
    status: "sent",
    link: "https://hangyeol.example/g/4kqz9",
  },
  {
    id: "w-002",
    name: "윤O주",
    room: "아름실",
    grade: "2등급",
    photoCount: 3,
    highlights: ["체중 변화 관찰", "단백질 음료 제공"],
    programs: ["바다에 종이배 띄우기"],
    noteCount: 4,
    status: "ready",
  },
  {
    id: "w-003",
    name: "박O자",
    room: "야구공",
    grade: "4등급",
    photoCount: 2,
    highlights: ["욕창 부위 드레싱 진행", "활력징후 안정"],
    programs: ["오전 체조"],
    noteCount: 3,
    status: "ready",
  },
  {
    id: "w-004",
    name: "이O훈",
    room: "이븐",
    grade: "인지지원등급",
    photoCount: 5,
    highlights: ["허벅지 통증 → 물리치료 후 호전", "프로그램 적극 참여"],
    programs: ["실버팔팔뇌체조", "노인건강체조"],
    noteCount: 6,
    status: "sent",
    link: "https://hangyeol.example/g/8mxw2",
  },
  {
    id: "w-005",
    name: "정진수",
    room: "다이아몬드",
    grade: "4등급",
    photoCount: 1,
    highlights: ["응급처치 1건 기록", "오늘 컨디션 회복"],
    programs: ["—"],
    noteCount: 2,
    status: "draft",
  },
  {
    id: "w-006",
    name: "임O우",
    room: "22호",
    grade: "4등급",
    photoCount: 3,
    highlights: ["코피 발생 후 안정", "오전 체조 참여"],
    programs: ["오전 체조"],
    noteCount: 3,
    status: "ready",
  },
  {
    id: "w-007",
    name: "김땡땡",
    room: "래미안실",
    grade: "3등급",
    photoCount: 4,
    highlights: ["인지 프로그램 적극 참여", "음악에 맞춰 노래"],
    programs: ["1000화투놀이", "음악 활동"],
    noteCount: 4,
    status: "ready",
  },
  {
    id: "w-008",
    name: "한O희",
    room: "미소방",
    grade: "3등급",
    photoCount: 2,
    highlights: ["욕창 도포 관리", "활력징후 정상"],
    programs: ["노래 교실"],
    noteCount: 3,
    status: "draft",
  },
];

const statusConfig: Record<
  WeeklyResidentStatus,
  { label: string; tone: string }
> = {
  ready: { label: "발송 준비", tone: "bg-[#EEF6FF] text-[#256FC1]" },
  draft: { label: "초안", tone: "bg-[#F2F5F8] text-[#5D6B7B]" },
  sent: { label: "발송 완료", tone: "bg-[#EDF7F1] text-[#317657]" },
};

const photoGradients = [
  "linear-gradient(135deg,#FCE7C2 0%,#F2B07A 100%)",
  "linear-gradient(135deg,#CFE7F5 0%,#7FB3D6 100%)",
  "linear-gradient(135deg,#E1ECCB 0%,#A4C079 100%)",
  "linear-gradient(135deg,#F1D8E5 0%,#C788A1 100%)",
];

function PageIntro({ weekLabel }: { weekLabel: string }) {
  return (
    <section className="px-1 py-2">
      <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF6FF] px-3 py-1.5 text-[14px] text-[#256FC1]">
        <CalendarDays className="h-4 w-4" />
        일주일 알림
      </div>
      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[30px] leading-tight tracking-[-0.02em] text-[#14233A]" style={{ fontWeight: 820 }}>
            한 주 요약을 알림장으로 만들어 보내기
          </h1>
          <p className="mt-3 max-w-3xl text-[16px] leading-relaxed text-[#5D6B7B]">
            지난 7일간의 케어·프로그램 기록과 사진을 한 장으로 정리하고, 보호자만 볼 수 있는 알림장 링크를 만들어 발송합니다.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-[#DCE6F2] bg-white p-1 pl-2 shadow-[0_10px_28px_-24px_rgba(28,64,108,0.42)]">
          <button
            type="button"
            aria-label="이전 주"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#4E6074] hover:bg-[#FBFDFF]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-2 text-[14px] text-[#14233A]" style={{ fontWeight: 760 }}>
            {weekLabel}
          </span>
          <button
            type="button"
            aria-label="다음 주"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#4E6074] hover:bg-[#FBFDFF]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

function WeeklyStats() {
  const stats = [
    { label: "정리 대상", value: "42명", desc: "이번 주 동의 보호자 기준" },
    { label: "수집된 사진", value: "138장", desc: "프로그램·생활 사진 합계" },
    { label: "발송 완료", value: "12명", desc: "이미 알림장 전송됨" },
    { label: "검토 대기", value: "30명", desc: "초안·미발송 포함" },
  ];

  return (
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-lg border border-[#DCE6F2] bg-white p-4 shadow-[0_18px_56px_-48px_rgba(28,64,108,0.38)]"
        >
          <p className="text-[13px] text-[#667486]">{stat.label}</p>
          <p className="mt-2 text-[28px] leading-none tracking-[-0.02em] text-[#14233A]" style={{ fontWeight: 840 }}>
            {stat.value}
          </p>
          <p className="mt-2 text-[12px] text-[#7A8898]">{stat.desc}</p>
        </div>
      ))}
    </section>
  );
}

function PhotoStrip({ count }: { count: number }) {
  const visible = Math.min(count, 3);
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: visible }).map((_, i) => (
        <span
          key={i}
          className="relative h-14 w-14 overflow-hidden rounded-lg ring-1 ring-[#E1EAF4]"
          style={{ backgroundImage: photoGradients[i % photoGradients.length] }}
        >
          <span className="absolute inset-0 flex items-center justify-center text-white/80">
            <ImageIcon className="h-5 w-5" />
          </span>
        </span>
      ))}
      {count > visible ? (
        <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#F2F5F8] text-[13px] text-[#4E6074]" style={{ fontWeight: 720 }}>
          +{count - visible}
        </span>
      ) : null}
    </div>
  );
}

function ResidentCard({ resident }: { resident: WeeklyResident }) {
  const status = statusConfig[resident.status];

  return (
    <article className="flex flex-col gap-4 rounded-lg border border-[#DCE6F2] bg-white p-5 shadow-[0_18px_56px_-48px_rgba(28,64,108,0.38)]">
      <header className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[18px] tracking-[-0.02em] text-[#14233A]" style={{ fontWeight: 820 }}>
              {resident.name} 어르신
            </h3>
            <span className={`rounded-full px-2 py-0.5 text-[12px] ${status.tone}`}>{status.label}</span>
          </div>
          <p className="mt-1 text-[13px] text-[#7A8898]">
            {resident.room} · {resident.grade}
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-full border border-[#E1EAF4] bg-[#FBFDFF] px-2.5 py-1 text-[12px] text-[#4E6074]">
          <Camera className="h-3.5 w-3.5" />
          {resident.photoCount}장
        </div>
      </header>

      <PhotoStrip count={resident.photoCount} />

      <div>
        <p className="text-[13px] text-[#667486]" style={{ fontWeight: 720 }}>
          이번 주 주요 메모
        </p>
        <ul className="mt-2 space-y-1.5">
          {resident.highlights.map((h) => (
            <li key={h} className="flex items-start gap-2 text-[14px] leading-relaxed text-[#4E6074]">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5792CF]" />
              {h}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {resident.programs.map((p) => (
          <span key={p} className="rounded-full bg-[#F2F5F8] px-2.5 py-1 text-[12px] text-[#4E6074]">
            {p}
          </span>
        ))}
        <span className="rounded-full bg-[#FFF6E8] px-2.5 py-1 text-[12px] text-[#A86516]">메모 {resident.noteCount}건</span>
      </div>

      {resident.status === "sent" && resident.link ? (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#D7E8DC] bg-[#FBFEFC] px-3 py-2">
          <span className="truncate text-[12px] text-[#317657]">{resident.link}</span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label="링크 복사"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#317657] hover:bg-white"
            >
              <Copy className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="새 탭 열기"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#317657] hover:bg-white"
            >
              <ExternalLink className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="h-10 rounded-lg border border-[#DCE6F2] bg-white text-[13px] text-[#4E6074] hover:border-[#BBD2EA]"
            style={{ fontWeight: 720 }}
          >
            미리보기
          </button>
          <button
            type="button"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#256FC1] text-[13px] text-white hover:bg-[#1F5FA7]"
            style={{ fontWeight: 760 }}
          >
            <Send className="h-3.5 w-3.5" />
            알림장 링크 생성
          </button>
        </div>
      )}
    </article>
  );
}

function BulkBar({ readyCount }: { readyCount: number }) {
  return (
    <section className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-lg border border-[#CFE0F2] bg-white/95 p-4 shadow-[0_24px_60px_-40px_rgba(28,64,108,0.6)] backdrop-blur sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-[15px] text-[#14233A]" style={{ fontWeight: 760 }}>
          발송 준비 {readyCount}명 일괄 처리
        </p>
        <p className="mt-0.5 text-[12px] text-[#7A8898]">
          선택한 어르신의 알림장 링크를 한 번에 생성하고 보호자에게 발송합니다.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="h-10 rounded-lg border border-[#DCE6F2] bg-white px-4 text-[14px] text-[#4E6074]"
          style={{ fontWeight: 720 }}
        >
          모두 미리보기
        </button>
        <button
          type="button"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#256FC1] px-4 text-[14px] text-white shadow-[0_18px_34px_-24px_rgba(37,111,193,0.8)]"
          style={{ fontWeight: 760 }}
        >
          <Send className="h-4 w-4" />
          {readyCount}명 일괄 발송
        </button>
      </div>
    </section>
  );
}

export function AdminWeeklyPage() {
  const [weekLabel] = useState("4월 21일 - 4월 27일");
  const readyCount = weekResidents.filter((r) => r.status === "ready").length;

  return (
    <div className="min-h-screen bg-[#F4F8FC] text-[#14233A]">
      <DashboardHeader />

      <main className="admin-dashboard-enter relative">
        <div className="relative mx-auto max-w-[1320px] space-y-6 px-5 py-6 sm:px-8 lg:py-8">
          <PageIntro weekLabel={weekLabel} />
          <WeeklyStats />

          <section className="rounded-lg border border-[#DCE6F2] bg-white p-4 shadow-[0_18px_56px_-48px_rgba(28,64,108,0.38)]">
            <div className="mb-4 flex flex-col gap-2 border-b border-[#E6EEF7] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-[18px] tracking-[-0.02em] text-[#14233A]" style={{ fontWeight: 820 }}>
                  어르신별 한 주 요약
                </h2>
                <p className="mt-1 text-[13px] text-[#667486]">
                  메모와 사진을 검토한 뒤 알림장 링크를 만들어 보호자에게 보냅니다.
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[12px]">
                <span className="rounded-full bg-[#EDF7F1] px-2.5 py-1 text-[#317657]">
                  <Check className="mr-1 inline h-3 w-3" />
                  발송 {weekResidents.filter((r) => r.status === "sent").length}
                </span>
                <span className="rounded-full bg-[#EEF6FF] px-2.5 py-1 text-[#256FC1]">준비 {readyCount}</span>
                <span className="rounded-full bg-[#F2F5F8] px-2.5 py-1 text-[#5D6B7B]">
                  초안 {weekResidents.filter((r) => r.status === "draft").length}
                </span>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {weekResidents.map((resident) => (
                <ResidentCard key={resident.id} resident={resident} />
              ))}
            </div>
          </section>

          <BulkBar readyCount={readyCount} />
        </div>
      </main>

      <footer className="border-t border-[#DCE6F2] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-6 text-[13px] text-[#6B7785] sm:px-8 md:flex-row md:items-center md:justify-between">
          <span>한결 관리자 포털 · 한 주 요약을 보호자에게 알기 쉬운 알림장으로 전달합니다.</span>
          <span>운영 지원 contact@hangyeol.example</span>
        </div>
      </footer>
    </div>
  );
}
