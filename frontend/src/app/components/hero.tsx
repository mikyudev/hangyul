import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  HandHeart,
  HeartPulse,
  MessageCircleHeart,
  Search,
  Send,
  UploadCloud,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { EvergreenLogoMark, LogoText } from "./logo-text";

const previewTabs: Array<{
  id: "facility" | "family" | "care" | "support" | "message";
  label: string;
  icon: LucideIcon;
}> = [
  { id: "facility", label: "요양시설", icon: Building2 },
  { id: "family", label: "가족 안심", icon: HandHeart },
  { id: "care", label: "케어 기록", icon: HeartPulse },
  { id: "support", label: "생활지원", icon: UsersRound },
  { id: "message", label: "알림톡", icon: Send },
];

const previewCopy = {
  facility: {
    title: "요양시설 업무를 한 화면에서",
    caption: "문서 업로드부터 검토, 보호자 발송까지 한 흐름으로 이어집니다.",
  },
  family: {
    title: "보호자가 안심하는 하루 리포트",
    caption: "식사, 활동, 특이사항을 보기 쉬운 메시지로 전달합니다.",
  },
  care: {
    title: "케어 기록을 검토 가능한 표로",
    caption: "입소자별 상태와 문서 출처를 빠르게 확인합니다.",
  },
  support: {
    title: "생활지원 활동을 그룹으로 정리",
    caption: "층, 프로그램, 상태별로 묶어 사진과 추가 안내문구를 붙입니다.",
  },
  message: {
    title: "발송 전 보호자 화면 미리보기",
    caption: "보호자가 실제로 받는 톤과 정보를 발송 전에 확인합니다.",
  },
};

function PreviewMockup({ activeId }: { activeId: keyof typeof previewCopy }) {
  if (activeId === "family") {
    return (
      <div className="grid gap-5 lg:grid-cols-[0.82fr_1.18fr]">
        <div className="rounded-[28px] bg-[#FBEFCF] p-5">
          <div className="rounded-[24px] bg-white p-6 shadow-[0_28px_52px_-38px_rgba(31,42,33,0.35)]">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF1ED] text-[#4F7A6A]">
                <MessageCircleHeart className="h-6 w-6" />
              </span>
              <div>
                <p className="text-[18px] text-[#1F2A21]" style={{ fontWeight: 700 }}>김영숙 어르신</p>
                <p className="mt-1 text-[13px] text-[#6D746B]">오늘 오후 6:02 도착</p>
              </div>
            </div>
            <p className="mt-7 text-[30px] leading-tight text-[#1F2A21]" style={{ fontWeight: 700 }}>
              전반적으로 양호해요
            </p>
            <p className="mt-4 text-[15px] leading-relaxed text-[#5F685F]">
              식사와 프로그램 참여가 안정적이었고, 편안한 하루를 보내셨습니다.
            </p>
          </div>
        </div>

        <div className="rounded-[28px] border border-[#E1E8E2] bg-white p-6">
          <p className="text-[13px] text-[#6D746B]">보호자 상세페이지</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {["식사 3/4 이상", "복약 완료", "수면 7시간", "특이사항 없음"].map((item) => (
              <div key={item} className="rounded-[20px] bg-[#F7F8F5] p-5 text-[16px] text-[#1F2A21]" style={{ fontWeight: 700 }}>
                {item}
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-[22px] bg-[#EEF3ED] p-5">
            <p className="text-[14px] text-[#4F7A6A]">이번 주 흐름</p>
            <div className="mt-5 flex h-28 items-end gap-2">
              {[44, 64, 58, 82, 76, 88, 92].map((height, index) => (
                <span key={index} className="flex-1 rounded-full bg-[#9FB8A8]" style={{ height }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeId === "care") {
    return (
      <div className="grid gap-5 lg:grid-cols-[0.74fr_1.26fr]">
        <div className="rounded-[28px] border border-[#E1E8E2] bg-white p-6">
          <p className="text-[13px] text-[#6D746B]">업로드 문서</p>
          <div className="mt-5 space-y-3">
            {["케어기록_김영숙.xlsx", "상담일지_박정자.xlsx", "프로그램_오전체조.xlsx"].map((file) => (
              <div key={file} className="flex items-center gap-3 rounded-[18px] bg-[#F7F8F5] p-4">
                <UploadCloud className="h-5 w-5 text-[#4F7A6A]" />
                <span className="min-w-0 truncate text-[14px] text-[#1F2A21]" style={{ fontWeight: 700 }}>
                  {file}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-[#E1E8E2] bg-white">
          {[
            ["김영숙", "301호", "식사 양호 / 활력 정상", "정상"],
            ["박정자", "302호", "점심 1/2 섭취", "확인 필요"],
            ["이순례", "305호", "혈압 정상 / 수면 7시간", "정상"],
            ["최말순", "405호", "프로그램 사진 필요", "확인 필요"],
          ].map(([name, room, care, status]) => (
            <div key={name} className="grid grid-cols-[0.7fr_0.5fr_1.3fr_0.7fr] items-center border-b border-[#EEF1ED] px-5 py-4 text-[14px] last:border-b-0">
              <span className="text-[#1F2A21]" style={{ fontWeight: 700 }}>{name}</span>
              <span className="text-[#6D746B]">{room}</span>
              <span className="truncate text-[#4B554D]">{care}</span>
              <span className={`justify-self-start rounded-full px-3 py-1 text-[12px] ${status === "정상" ? "bg-[#EAF5EE] text-[#317657]" : "bg-[#FFF3E1] text-[#996118]"}`}>
                {status}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeId === "support") {
    return (
      <div className="grid gap-5 lg:grid-cols-3">
        {[
          ["2층", "식사 보조 6명", "64%"],
          ["3층", "오전 체조 18명", "86%"],
          ["4층", "산책 동행 9명", "48%"],
        ].map(([floor, label, width]) => (
          <div key={floor} className="rounded-[28px] border border-[#E1E8E2] bg-white p-6">
            <span className="rounded-full bg-[#EAF1ED] px-3 py-1 text-[13px] text-[#4F7A6A]">{floor}</span>
            <p className="mt-6 text-[22px] text-[#1F2A21]" style={{ fontWeight: 700 }}>{label}</p>
            <div className="mt-6 h-3 rounded-full bg-[#EEF1ED]">
              <div className="h-full rounded-full bg-[#9FB8A8]" style={{ width }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (activeId === "message") {
    return (
      <div className="grid gap-5 lg:grid-cols-[0.82fr_1.18fr]">
        <div className="rounded-[28px] bg-[#FBEFCF] p-5">
          <div className="rounded-[24px] bg-white p-6">
            <p className="text-[14px] text-[#745B26]" style={{ fontWeight: 700 }}>알림톡 미리보기</p>
            <h3 className="mt-6 text-[28px] text-[#1F2A21]" style={{ fontWeight: 700 }}>
              [오늘 리포트] 김영숙 어르신
            </h3>
            <p className="mt-4 text-[17px] text-[#317657]" style={{ fontWeight: 700 }}>식사 양호 / 활력 정상</p>
            <button className="mt-7 h-12 w-full rounded-full bg-[#43A875] text-[15px] text-white">자세히 보기</button>
          </div>
        </div>
        <div className="rounded-[28px] border border-[#E1E8E2] bg-white p-6">
          <p className="text-[13px] text-[#6D746B]">발송 상태</p>
          <div className="mt-5 space-y-3">
            {["김영숙 보호자 발송 완료", "박정자 보호자 확인 필요", "이순례 보호자 예약"].map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-[18px] bg-[#F7F8F5] p-4 text-[15px] text-[#1F2A21]" style={{ fontWeight: 700 }}>
                <Send className="h-5 w-5 text-[#4F7A6A]" />
                {item}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="rounded-[28px] border border-[#E1E8E2] bg-white p-6">
        <div className="flex h-[52px] items-center gap-3 rounded-full border border-[#E1E8E2] bg-[#F7F8F5] px-5">
          <Search className="h-5 w-5 text-[#7A8A81]" />
          <span className="text-[16px] text-[#7A8A81]">지역 또는 시설명 검색</span>
        </div>
        <div className="relative mt-6 h-[300px] overflow-hidden rounded-[26px] bg-[#E8EFEA]">
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.46)_1px,transparent_1px),linear-gradient(0deg,rgba(255,255,255,0.46)_1px,transparent_1px)] bg-[length:58px_58px]" />
          <span className="absolute left-[40%] top-[40%] flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#1F2A21] text-white">
            <Building2 className="h-6 w-6" />
          </span>
        </div>
      </div>

      <div className="rounded-[28px] border border-[#E1E8E2] bg-white p-6">
        <p className="text-[13px] text-[#6D746B]">오늘 발송 준비 현황</p>
        <p className="mt-3 text-[40px] text-[#1F2A21]" style={{ fontWeight: 700 }}>42명</p>
        <div className="mt-7 space-y-3">
          {["문서 3건 검증 완료", "확인 필요 7건 분리", "보호자 발송 예약 가능"].map((item) => (
            <div key={item} className="flex items-center gap-3 rounded-[18px] bg-[#F7F8F5] p-4 text-[15px] text-[#1F2A21]" style={{ fontWeight: 700 }}>
              <CheckCircle2 className="h-5 w-5 text-[#4F7A6A]" />
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function EuonymusAnnotation() {
  return (
    <div
      className="euonymus-annotation pointer-events-none absolute left-[84%] top-[14%] hidden h-[84px] w-[204px] overflow-visible text-black sm:block"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 112 70"
        className="absolute left-0 top-[20px] h-[52px] w-[102px] overflow-visible"
        fill="none"
      >
        <path
          className="euonymus-annotation-arrow"
          pathLength={1}
          d="M96 12C78 17 64 29 53 44C47 52 58 58 64 50C70 41 60 37 49 42C35 48 22 52 9 56"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          className="euonymus-annotation-arrow-head"
          pathLength={1}
          d="M9 56L24 44M9 56L28 61"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className="euonymus-annotation-label absolute left-[110px] top-[7px] whitespace-nowrap text-[20px] text-black"
        style={{ fontWeight: 780 }}
      >
        사철나무
      </span>
    </div>
  );
}

export function Hero() {
  const [activeId, setActiveId] = useState<keyof typeof previewCopy>("facility");
  const activeCopy = previewCopy[activeId];

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-[radial-gradient(circle_at_22%_48%,rgba(234,226,205,0.24)_0%,rgba(234,226,205,0)_38%),radial-gradient(circle_at_78%_46%,rgba(218,234,222,0.4)_0%,rgba(218,234,222,0)_40%),linear-gradient(180deg,#FAFAF7_0%,#FAFAF7_38%,#F9FAF6_72%,#FAFAF7_100%)]"
    >
      <div
        data-hero-parallax
        className="pointer-events-none absolute inset-x-0 top-0 h-[760px] bg-[radial-gradient(ellipse_at_50%_10%,rgba(232,239,229,0.64)_0%,rgba(250,250,247,0)_70%)]"
      />
      <div className="pointer-events-none absolute left-[7%] top-[22%] h-80 w-80 rounded-full bg-[#E7DAC2]/28 blur-3xl" />
      <div className="pointer-events-none absolute right-[7%] top-[22%] h-96 w-96 rounded-full bg-[#C5DCCF]/36 blur-3xl" />

      <div className="relative mx-auto flex min-h-[100svh] max-w-[1280px] flex-col px-5 pb-7 pt-[92px] sm:px-8 sm:pb-9 sm:pt-[104px] lg:pt-[112px]">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="relative mx-auto flex w-full max-w-[860px] items-center justify-center">
            <div className="pointer-events-none absolute inset-[-140px] bg-[radial-gradient(circle_at_50%_40%,rgba(242,247,241,0.72)_0%,rgba(242,247,241,0.34)_34%,rgba(242,247,241,0)_70%)]" />
            <div className="relative flex flex-col items-center">
              <div className="relative">
                <EvergreenLogoMark grow className="h-[clamp(168px,24svh,238px)] w-[clamp(124px,17svh,174px)]" />
                <EuonymusAnnotation />
              </div>
              <span data-hero-reveal>
                <LogoText
                  className="mt-[-2px] text-[clamp(58px,8.2svh,80px)] leading-none text-black"
                  textClassName="tracking-[-0.04em]"
                />
              </span>
            </div>
          </div>

          <p
            data-hero-reveal
            className="mt-9 max-w-[960px] text-[clamp(22px,3.45svh,32px)] leading-[1.66] text-[#6D746B]"
            style={{ fontWeight: 700 }}
          >
            상담·간호·생활일지를 업로드하면 AI가 정리하고,
            <br className="hidden sm:block" />
            실무자는 빠르게 검토해 보호자에게 전달합니다.
          </p>

          <div data-hero-reveal className="mt-8 flex flex-wrap items-center justify-center gap-5">
            <a
              href="#guardian"
              className="inline-flex h-[clamp(54px,6.4svh,64px)] items-center justify-center rounded-full bg-[#1F2A21] px-9 text-[clamp(19px,2.35svh,22px)] text-white shadow-[0_18px_34px_-24px_rgba(31,42,33,0.78)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#141A15] active:translate-y-0 sm:px-10"
              style={{ fontWeight: 700 }}
            >
              보호자 페이지
            </a>
            <a
              href="/admin/login"
              className="inline-flex h-[clamp(54px,6.4svh,64px)] items-center justify-center rounded-full bg-[#F2F3EF] px-9 text-[clamp(19px,2.35svh,22px)] text-[#6A7168] transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:text-[#1F2A21] active:translate-y-0 sm:px-10"
              style={{ fontWeight: 700 }}
            >
              관리자 페이지
            </a>
          </div>
        </div>
      </div>

      <section
        id="service"
        data-preview-shell
        data-section-reveal
        className="relative mx-auto max-w-[1320px] px-5 pb-28 pt-20 sm:px-8"
      >
        <div data-section-heading className="mx-auto max-w-3xl text-center">
          <p className="text-[14px] uppercase tracking-[0.28em] text-[#7B8279]">Preview</p>
          <h2 className="mt-3 text-[34px] leading-tight text-[#1F2A21] sm:text-[48px]" style={{ fontWeight: 700 }}>
            한결이 정리하는 업무 화면
          </h2>
          <p className="mt-4 text-[18px] leading-relaxed text-[#6D746B]">
            탭을 눌러 보호자와 실무자가 만나는 핵심 화면을 미리 확인할 수 있습니다.
          </p>
        </div>

        <div
          data-trust-tabs
          data-reveal-item
          className="mt-12 flex w-full flex-wrap items-center justify-center gap-x-9 gap-y-4"
          role="tablist"
          aria-label="한결 서비스 미리보기"
        >
          {previewTabs.map(({ id, label, icon: Icon }) => {
            const isActive = activeId === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls="landing-preview-panel"
                onClick={() => setActiveId(id)}
                className={`inline-flex h-[68px] items-center gap-3 rounded-full px-8 text-[24px] transition-all duration-300 ${
                  isActive
                    ? "bg-[#1F2A21] text-white shadow-[0_18px_34px_-24px_rgba(31,42,33,0.78)]"
                    : "text-[#7B8279] hover:bg-white/78 hover:text-[#1F2A21]"
                }`}
                style={{ fontWeight: 700 }}
              >
                <Icon className="h-7 w-7" strokeWidth={2.2} />
                {label}
              </button>
            );
          })}
        </div>

        <div
          id="landing-preview-panel"
          key={activeId}
          data-reveal-item
          role="tabpanel"
          className="preview-panel-motion mt-12 overflow-hidden rounded-[36px] border border-white/80 bg-white/86 p-5 shadow-[0_42px_110px_-62px_rgba(31,42,33,0.5)] backdrop-blur"
        >
          <div className="flex flex-col gap-4 border-b border-[#EEF1ED] px-3 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[13px] uppercase tracking-[0.22em] text-[#7B8279]">Live Preview</p>
              <h3 className="mt-2 text-[28px] text-[#1F2A21]" style={{ fontWeight: 700 }}>
                {activeCopy.title}
              </h3>
              <p className="mt-2 text-[15px] text-[#6D746B]">{activeCopy.caption}</p>
            </div>
            <span className="inline-flex h-11 items-center rounded-full bg-[#EAF1ED] px-4 text-[14px] text-[#4F7A6A]" style={{ fontWeight: 700 }}>
              {previewTabs.find((tab) => tab.id === activeId)?.label}
            </span>
          </div>
          <div className="p-3 pt-5">
            <PreviewMockup activeId={activeId} />
          </div>
        </div>
      </section>
    </section>
  );
}
