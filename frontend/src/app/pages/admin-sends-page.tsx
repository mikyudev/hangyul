import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Search,
  Send,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { DashboardHeader } from "../components/admin-dashboard/dashboard-header";

type SendStatus = "success" | "partial" | "failed" | "scheduled";

type SendRecord = {
  id: string;
  date: string;
  template: string;
  total: number;
  succeeded: number;
  failed: number;
  channel: string;
  sender: string;
  preview: string;
  status: SendStatus;
};

const sendRecords: SendRecord[] = [
  {
    id: "s-001",
    date: "2026.04.27 18:00",
    template: "일일 안부 안내 (TPL-B)",
    total: 42,
    succeeded: 42,
    failed: 0,
    channel: "카카오 알림톡",
    sender: "박민정 선생님",
    preview: "오늘은 식사와 프로그램 참여가 안정적이었고, 전반적으로 편안한 하루를 보내셨습니다.",
    status: "success",
  },
  {
    id: "s-002",
    date: "2026.04.26 18:00",
    template: "일일 안부 안내 (TPL-B)",
    total: 42,
    succeeded: 41,
    failed: 1,
    channel: "카카오 알림톡",
    sender: "박민정 선생님",
    preview: "일부 어르신께서 점심 식사량이 적으셨으나, 저녁에는 무리 없이 식사하셨습니다.",
    status: "partial",
  },
  {
    id: "s-003",
    date: "2026.04.25 18:00",
    template: "주간 요약 (TPL-W)",
    total: 42,
    succeeded: 42,
    failed: 0,
    channel: "카카오 알림톡 + SMS",
    sender: "박민정 선생님",
    preview: "이번 주는 가족사진 액자만들기 프로그램이 진행되었고, 다수의 어르신께서 즐거워하셨습니다.",
    status: "success",
  },
  {
    id: "s-004",
    date: "2026.04.24 18:00",
    template: "일일 안부 안내 (TPL-B)",
    total: 41,
    succeeded: 41,
    failed: 0,
    channel: "카카오 알림톡",
    sender: "이지원 선생님",
    preview: "오후 원예 활동에 다수 어르신께서 적극적으로 참여하셨습니다.",
    status: "success",
  },
  {
    id: "s-005",
    date: "2026.04.23 18:00",
    template: "외래 일정 안내 (TPL-V)",
    total: 3,
    succeeded: 2,
    failed: 1,
    channel: "카카오 알림톡",
    sender: "박민정 선생님",
    preview: "내일 외래 진료가 예정되어 있습니다. 출발 시간과 동행자를 확인해 주세요.",
    status: "partial",
  },
  {
    id: "s-006",
    date: "2026.04.28 18:00 예약",
    template: "일일 안부 안내 (TPL-B)",
    total: 42,
    succeeded: 0,
    failed: 0,
    channel: "카카오 알림톡",
    sender: "—",
    preview: "발송 예정 (다음 사이클)",
    status: "scheduled",
  },
];

const statusConfig: Record<SendStatus, { label: string; tone: string; icon: LucideIcon }> = {
  success: { label: "성공", tone: "bg-[#EDF7F1] text-[#317657]", icon: CheckCircle2 },
  partial: { label: "일부 실패", tone: "bg-[#FFF6E8] text-[#A86516]", icon: Clock },
  failed: { label: "실패", tone: "bg-[#FCE9E7] text-[#B23B30]", icon: XCircle },
  scheduled: { label: "예약", tone: "bg-[#EEF6FF] text-[#256FC1]", icon: Calendar },
};

function PageIntro() {
  return (
    <section className="px-1 py-2">
      <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF6FF] px-3 py-1.5 text-[14px] text-[#256FC1]">
        <Send className="h-4 w-4" />
        발송 내역
      </div>
      <h1 className="mt-4 text-[30px] leading-tight tracking-[-0.02em] text-[#14233A]" style={{ fontWeight: 820 }}>
        그동안 보호자에게 보낸 알림 모두 보기
      </h1>
      <p className="mt-3 max-w-3xl text-[16px] leading-relaxed text-[#5D6B7B]">
        일자별 발송 결과와 본문, 도달률을 한 곳에서 확인합니다. 실패 건은 사유와 재발송 가능 여부를 함께 확인할 수 있습니다.
      </p>
    </section>
  );
}

function SummaryStats() {
  const stats = [
    { label: "총 발송", value: "1,284건", desc: "전체 누적" },
    { label: "이번 달", value: "126건", desc: "4월 누적" },
    { label: "성공률", value: "98.7%", desc: "최근 30일 기준" },
    { label: "평균 도달", value: "42명", desc: "1회 발송 기준" },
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

function FilterBar() {
  const filters = ["전체", "성공", "일부 실패", "실패", "예약"];

  return (
    <section className="rounded-lg border border-[#DCE6F2] bg-white p-4 shadow-[0_10px_28px_-24px_rgba(28,64,108,0.42)]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <label className="flex h-11 min-w-0 items-center gap-3 rounded-full border border-[#C7DAEE] bg-[#FBFDFF] px-4 lg:w-1/2">
          <Search className="h-4 w-4 text-[#7890A8]" />
          <input
            type="search"
            placeholder="템플릿명, 발송자, 본문 검색"
            className="h-full min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-[#899BAD]"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {filters.map((label, i) => (
            <button
              key={label}
              type="button"
              className={`h-9 rounded-full border px-3 text-[13px] transition ${
                i === 0
                  ? "border-[#256FC1] bg-[#EEF6FF] text-[#256FC1]"
                  : "border-[#DCE6F2] bg-white text-[#4E6074] hover:border-[#BBD2EA] hover:bg-[#FBFDFF]"
              }`}
              style={{ fontWeight: 720 }}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            className="inline-flex h-9 items-center gap-2 rounded-full border border-[#DCE6F2] bg-white px-3 text-[13px] text-[#4E6074] hover:border-[#BBD2EA]"
            style={{ fontWeight: 720 }}
          >
            <Calendar className="h-4 w-4" />
            기간 선택
          </button>
        </div>
      </div>
    </section>
  );
}

function SendList() {
  return (
    <section className="rounded-lg border border-[#DCE6F2] bg-white shadow-[0_18px_56px_-48px_rgba(28,64,108,0.38)]">
      <div className="flex items-center justify-between border-b border-[#E6EEF7] px-5 py-4">
        <h2 className="text-[18px] tracking-[-0.02em] text-[#14233A]" style={{ fontWeight: 820 }}>
          최근 발송
        </h2>
        <button
          type="button"
          className="inline-flex h-9 items-center gap-2 rounded-full border border-[#DCE6F2] bg-white px-3 text-[13px] text-[#4E6074] hover:border-[#BBD2EA]"
          style={{ fontWeight: 720 }}
        >
          <Download className="h-4 w-4" />
          CSV 내보내기
        </button>
      </div>

      <ul className="divide-y divide-[#E6EEF7]">
        {sendRecords.map((rec) => {
          const StatusIcon = statusConfig[rec.status].icon;
          return (
            <li key={rec.id} className="px-5 py-4 transition hover:bg-[#FBFDFF]">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#EEF6FF] text-[#256FC1]">
                    <Send className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] text-[#14233A]" style={{ fontWeight: 760 }}>
                        {rec.template}
                      </span>
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] ${statusConfig[rec.status].tone}`}>
                        <StatusIcon className="h-3.5 w-3.5" />
                        {statusConfig[rec.status].label}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[13px] text-[#7A8898]">
                      {rec.date} · {rec.channel} · {rec.sender}
                    </p>
                    <p className="mt-2 line-clamp-1 text-[14px] text-[#4E6074]">{rec.preview}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-5 lg:gap-7">
                  <div className="text-right">
                    <p className="text-[12px] text-[#7A8898]">대상</p>
                    <p className="text-[16px] text-[#14233A]" style={{ fontWeight: 780 }}>
                      {rec.total}명
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[12px] text-[#7A8898]">성공</p>
                    <p className="text-[16px] text-[#317657]" style={{ fontWeight: 780 }}>
                      {rec.succeeded}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[12px] text-[#7A8898]">실패</p>
                    <p
                      className={`text-[16px] ${rec.failed > 0 ? "text-[#B23B30]" : "text-[#7A8898]"}`}
                      style={{ fontWeight: 780 }}
                    >
                      {rec.failed}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-[#DCE6F2] bg-white px-3 text-[13px] text-[#256FC1] hover:border-[#BBD2EA]"
                    style={{ fontWeight: 720 }}
                  >
                    상세보기
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex items-center justify-between border-t border-[#E6EEF7] px-5 py-3 text-[13px] text-[#667486]">
        <span>1 - {sendRecords.length} / 1,284건</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="h-8 rounded-full border border-[#DCE6F2] bg-white px-3 text-[13px] text-[#4E6074]"
          >
            이전
          </button>
          <button
            type="button"
            className="h-8 rounded-full border border-[#256FC1] bg-[#EEF6FF] px-3 text-[13px] text-[#256FC1]"
            style={{ fontWeight: 720 }}
          >
            다음
          </button>
        </div>
      </div>
    </section>
  );
}

export function AdminSendsPage() {
  return (
    <div className="min-h-screen bg-[#F4F8FC] text-[#14233A]">
      <DashboardHeader />

      <main className="admin-dashboard-enter relative">
        <div className="relative mx-auto max-w-[1320px] space-y-6 px-5 py-6 sm:px-8 lg:py-8">
          <PageIntro />
          <SummaryStats />
          <FilterBar />
          <SendList />
        </div>
      </main>

      <footer className="border-t border-[#DCE6F2] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-6 text-[13px] text-[#6B7785] sm:px-8 md:flex-row md:items-center md:justify-between">
          <span>한결 관리자 포털 · 보호자에게 보낸 알림 내역을 안전하게 보관합니다.</span>
          <span>운영 지원 contact@hangyeol.example</span>
        </div>
      </footer>
    </div>
  );
}
