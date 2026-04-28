import { useState } from "react";
import {
  Activity,
  Building2,
  CalendarDays,
  CheckCircle2,
  HandHeart,
  HeartPulse,
  MapPin,
  MessageCircleHeart,
  Moon,
  Pill,
  Search,
  Send,
  Sparkles,
  Utensils,
  UsersRound,
} from "lucide-react";

const previewTabs = [
  {
    id: "facility",
    label: "요양시설",
    icon: Building2,
    title: "오늘 발송 준비 현황",
    summary: "업로드된 기록 3건을 기준으로 42명 발송 대기",
    metric: "42명",
  },
  {
    id: "family",
    label: "가족 안심",
    icon: HandHeart,
    title: "보호자 상세페이지",
    summary: "식사, 활력징후, 프로그램 참여를 한 화면에 정리",
    metric: "안심",
  },
  {
    id: "care",
    label: "케어 기록",
    icon: HeartPulse,
    title: "어르신별 추출 미리보기",
    summary: "층, 호실, 상태별로 필터링해 빠르게 검토",
    metric: "46명",
  },
  {
    id: "support",
    label: "생활지원",
    icon: UsersRound,
    title: "실무자 검토 큐",
    summary: "확인 필요한 초안과 상담 노출 항목만 분리",
    metric: "7건",
  },
  {
    id: "message",
    label: "알림톡",
    icon: Send,
    title: "발송 전 미리보기",
    summary: "보호자가 받는 문구와 링크를 발송 전에 확인",
    metric: "18:00",
  },
];

const facilityCards = [
  ["한결 케어홈", "1.2km", "입소 가능", "인지·원예 프로그램"],
  ["푸른숲 요양원", "2.4km", "대기 3명", "재활 운동 운영"],
  ["봄날 실버케어", "3.1km", "상담 가능", "가족 면회실"],
];

const reportItems = [
  ["오늘 리포트", "식사 안정 · 산책 참여", "확인 완료"],
  ["어제 리포트", "수면 7시간 · 특이사항 없음", "다시 보기"],
  ["주간 요약", "전반 컨디션 안정", "열람 가능"],
];

const careRows = [
  ["김영숙", "301호", "식사 양호 · 체온 36.5°C", "정상"],
  ["박정자", "302호", "점심 1/2 섭취 · 보호자 통화", "확인 필요"],
  ["이순례", "305호", "혈압 정상 · 수면 7시간", "정상"],
];

const supportSchedule = [
  ["월", "오전 산책", "18명"],
  ["화", "원예 활동", "22명"],
  ["수", "인지 놀이", "16명"],
  ["목", "노래 교실", "24명"],
];

const sendHistory = [
  ["김영숙 보호자", "발송 완료"],
  ["박정자 보호자", "확인 필요"],
  ["이순례 보호자", "미열람"],
];

function FacilityPreview() {
  return (
    <div className="grid min-h-[420px] gap-5 bg-[#FBFCFA] p-5 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="rounded-[24px] border border-[#E1E8E2] bg-white p-5">
        <div className="flex h-12 items-center gap-3 rounded-full border border-[#E1E8E2] bg-[#F7F8F5] px-4">
          <Search className="h-5 w-5 text-[#7A8A81]" />
          <span className="text-[15px] text-[#7A8A81]">지역 또는 시설명 검색</span>
        </div>
        <div className="relative mt-5 h-[290px] overflow-hidden rounded-[24px] bg-[#E8EFEA]">
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.44)_1px,transparent_1px),linear-gradient(0deg,rgba(255,255,255,0.44)_1px,transparent_1px)] bg-[length:58px_58px]" />
          <div className="absolute left-[16%] top-[20%] h-20 w-28 rounded-[999px] border border-white/70 bg-white/55" />
          <div className="absolute right-[12%] top-[18%] h-24 w-32 rounded-[999px] border border-white/70 bg-white/45" />
          <div className="absolute bottom-[18%] left-[26%] h-24 w-36 rounded-[999px] border border-white/70 bg-white/50" />
          {[
            ["left-[38%] top-[34%]", "한결"],
            ["left-[62%] top-[48%]", "푸른숲"],
            ["left-[23%] top-[56%]", "봄날"],
          ].map(([position, label]) => (
            <div key={label} className={`absolute ${position} flex -translate-x-1/2 -translate-y-1/2 flex-col items-center`}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1E2A24] text-white shadow-[0_14px_28px_-20px_rgba(30,42,36,0.7)]">
                <MapPin className="h-5 w-5" />
              </span>
              <span className="mt-1 rounded-full bg-white px-2.5 py-1 text-[11px] text-[#1E2A24]">{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-[24px] border border-[#E1E8E2] bg-white p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] text-[#6A766F]">우리 동네 요양시설</p>
            <h3 className="mt-1 text-[25px] tracking-[-0.04em] text-[#1E2A24]" style={{ fontWeight: 760 }}>
              가까운 시설 비교
            </h3>
          </div>
          <span className="rounded-full bg-[#EAF1ED] px-3 py-1 text-[12px] text-[#4F7A6A]">3곳 추천</span>
        </div>
        <div className="mt-5 space-y-3">
          {facilityCards.map(([name, distance, availability, program]) => (
            <div key={name} className="rounded-[20px] border border-[#EEF1ED] bg-[#FBFCFA] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[16px] text-[#1E2A24]" style={{ fontWeight: 720 }}>{name}</p>
                  <p className="mt-1 text-[12px] text-[#6A766F]">{distance} · 차량 8분</p>
                </div>
                <span className="rounded-full bg-[#FBEFCF] px-3 py-1 text-[12px] text-[#745B26]">{availability}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-full bg-white px-3 py-1.5 text-[12px] text-[#4F7A6A] ring-1 ring-[#E1E8E2]">{program}</span>
                <span className="rounded-full bg-white px-3 py-1.5 text-[12px] text-[#4F7A6A] ring-1 ring-[#E1E8E2]">가족 상담 가능</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FamilyPreview() {
  return (
    <div className="grid min-h-[420px] gap-5 bg-[#FBFCFA] p-5 lg:grid-cols-[0.92fr_1.08fr]">
      <div className="rounded-[24px] bg-[#FBEFCF] p-5">
        <div className="rounded-[22px] bg-white p-5 shadow-[0_22px_44px_-34px_rgba(30,42,36,0.3)]">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EAF1ED] text-[#4F7A6A]">
              <HandHeart className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[16px] text-[#1E2A24]" style={{ fontWeight: 760 }}>김영숙 어르신</p>
              <p className="mt-1 text-[12px] text-[#6A766F]">오늘 오후 6:02 도착</p>
            </div>
          </div>
          <p className="mt-5 text-[24px] leading-snug tracking-[-0.04em] text-[#1E2A24]" style={{ fontWeight: 760 }}>
            전반적으로 양호해요
          </p>
          <p className="mt-3 text-[14px] leading-relaxed text-[#5C6861]">
            식사와 프로그램 참여가 안정적이었고, 편안한 하루를 보내셨습니다.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            {[
              [Utensils, "식사", "3/4 이상"],
              [Pill, "복약", "완료"],
              [Moon, "수면", "7시간"],
              [Activity, "특이사항", "없음"],
            ].map(([Icon, label, value]) => (
              <div key={label as string} className="rounded-[16px] bg-[#F7F8F5] p-3">
                <Icon className="h-4 w-4 text-[#4F7A6A]" />
                <p className="mt-2 text-[12px] text-[#6A766F]">{label as string}</p>
                <p className="mt-0.5 text-[14px] text-[#1E2A24]" style={{ fontWeight: 700 }}>{value as string}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-[24px] border border-[#E1E8E2] bg-white p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] text-[#6A766F]">최근 받은 리포트</p>
            <h3 className="mt-1 text-[25px] tracking-[-0.04em] text-[#1E2A24]" style={{ fontWeight: 760 }}>
              다시 보는 안심 기록
            </h3>
          </div>
          <span className="rounded-full bg-[#EAF1ED] px-3 py-1 text-[12px] text-[#4F7A6A]">주간 안정</span>
        </div>
        <div className="mt-5 space-y-3">
          {reportItems.map(([title, desc, state]) => (
            <div key={title} className="flex items-center gap-3 rounded-[18px] bg-[#F7F8F5] px-4 py-3">
              <MessageCircleHeart className="h-5 w-5 text-[#4F7A6A]" />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] text-[#1E2A24]" style={{ fontWeight: 700 }}>{title}</p>
                <p className="mt-0.5 truncate text-[12px] text-[#6A766F]">{desc}</p>
              </div>
              <span className="rounded-full bg-white px-3 py-1 text-[11px] text-[#6A766F]">{state}</span>
            </div>
          ))}
        </div>
        <div className="mt-5 rounded-[20px] bg-[#F4F6F2] p-4">
          <p className="text-[13px] text-[#6A766F]">이번 주 컨디션 흐름</p>
          <div className="mt-4 flex items-end gap-2">
            {[44, 62, 58, 76, 82, 72, 86].map((height, index) => (
              <span key={index} className="flex-1 rounded-full bg-[#9FB8A8]" style={{ height }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function CarePreview() {
  return (
    <div className="grid min-h-[420px] gap-5 bg-[#FBFCFA] p-5 lg:grid-cols-[0.85fr_1.3fr_0.85fr]">
      <div className="rounded-[24px] border border-[#E1E8E2] bg-white p-5">
        <p className="text-[13px] text-[#6A766F]">업로드 문서</p>
        <div className="mt-4 space-y-3">
          {["케어기록_0427.xlsx", "운영기록지_4월4주.xlsx", "상담일지_4월.xlsx"].map((file, index) => (
            <div key={file} className="rounded-[18px] bg-[#F7F8F5] p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF1ED] text-[#4F7A6A]">{index + 1}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[13px] text-[#1E2A24]" style={{ fontWeight: 700 }}>{file}</span>
                  <span className="mt-1 block text-[11px] text-[#6A766F]">검증 완료</span>
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-5 rounded-[20px] bg-[#1E2A24] p-4 text-white">
          <p className="text-[12px] text-white/60">AI 추출 요약</p>
          <p className="mt-2 text-[28px] tracking-[-0.04em]" style={{ fontWeight: 780 }}>148건</p>
          <p className="mt-1 text-[12px] text-white/62">46명 어르신 자동 매칭</p>
        </div>
      </div>

      <div className="rounded-[24px] border border-[#E1E8E2] bg-white p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] text-[#6A766F]">어르신별 구조화 결과</p>
            <h3 className="mt-1 text-[25px] tracking-[-0.04em] text-[#1E2A24]" style={{ fontWeight: 760 }}>
              기록이 검토 가능한 표로 정리됩니다
            </h3>
          </div>
          <span className="rounded-full bg-[#FBEFCF] px-3 py-1 text-[12px] text-[#745B26]">7건 확인</span>
        </div>
        <div className="mt-5 overflow-hidden rounded-[20px] border border-[#EEF1ED]">
          {careRows.map(([name, room, care, status]) => (
            <div key={name} className="grid grid-cols-[0.75fr_0.6fr_1.3fr_0.7fr] items-center border-b border-[#EEF1ED] px-4 py-4 text-[13px] last:border-b-0">
              <span className="text-[#1E2A24]" style={{ fontWeight: 720 }}>{name}</span>
              <span className="text-[#6A766F]">{room}</span>
              <span className="truncate text-[#38443E]">{care}</span>
              <span className={`justify-self-start rounded-full px-2.5 py-1 text-[11px] ${status === "정상" ? "bg-[#EAF5EE] text-[#317657]" : "bg-[#FFF3E1] text-[#996118]"}`}>{status}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-[24px] border border-[#E1E8E2] bg-[#F7F8F5] p-5">
        <p className="text-[13px] text-[#6A766F]">AI 그룹화</p>
        <div className="mt-4 space-y-3">
          {["공통 안부 그룹 28명", "식사량 확인 그룹 6명", "상담일지 검토 3건"].map((item) => (
            <div key={item} className="rounded-[18px] bg-white p-4">
              <CheckCircle2 className="h-4 w-4 text-[#4F7A6A]" />
              <p className="mt-2 text-[14px] text-[#1E2A24]" style={{ fontWeight: 700 }}>{item}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SupportPreview() {
  return (
    <div className="grid min-h-[420px] gap-5 bg-[#FBFCFA] p-5 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="rounded-[24px] border border-[#E1E8E2] bg-white p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] text-[#6A766F]">주간 생활지원 일정</p>
            <h3 className="mt-1 text-[25px] tracking-[-0.04em] text-[#1E2A24]" style={{ fontWeight: 760 }}>
              프로그램과 참여 현황을 한눈에
            </h3>
          </div>
          <CalendarDays className="h-5 w-5 text-[#7FA68F]" />
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {supportSchedule.map(([day, program, count]) => (
            <div key={day} className="rounded-[20px] bg-[#F7F8F5] p-4">
              <span className="rounded-full bg-white px-3 py-1 text-[12px] text-[#4F7A6A]">{day}</span>
              <p className="mt-4 text-[17px] text-[#1E2A24]" style={{ fontWeight: 720 }}>{program}</p>
              <p className="mt-1 text-[12px] text-[#6A766F]">참여 예정 {count}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 rounded-[20px] bg-[#EAF1ED] p-4">
          <p className="text-[13px] text-[#4F7A6A]">사진/프로그램 첨부 어시스턴스</p>
          <p className="mt-2 text-[15px] text-[#1E2A24]" style={{ fontWeight: 700 }}>
            원예 활동 참여자 22명이 자동 선택되었습니다.
          </p>
        </div>
      </div>

      <div className="rounded-[24px] border border-[#E1E8E2] bg-[#F7F8F5] p-5">
        <p className="text-[13px] text-[#6A766F]">층별 생활지원</p>
        <div className="mt-5 space-y-3">
          {[
            ["2층", "식사 보조 6명", 64],
            ["3층", "프로그램 참여 18명", 86],
            ["4층", "산책 동행 9명", 48],
          ].map(([floor, label, width]) => (
            <div key={floor as string} className="rounded-[18px] bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-[15px] text-[#1E2A24]" style={{ fontWeight: 720 }}>{floor as string}</span>
                <span className="text-[12px] text-[#6A766F]">{label as string}</span>
              </div>
              <div className="mt-3 h-2.5 rounded-full bg-[#F0F2EE]">
                <div className="h-full rounded-full bg-[#9FB8A8]" style={{ width: `${width}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MessagePreview() {
  return (
    <div className="grid min-h-[420px] gap-5 bg-[#FBFCFA] p-5 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="rounded-[24px] bg-[#FBEFCF] p-5">
        <div className="rounded-[22px] bg-white p-5 shadow-[0_22px_44px_-34px_rgba(30,42,36,0.3)]">
          <div className="flex items-center gap-2 text-[#745B26]">
            <MessageCircleHeart className="h-5 w-5" />
            <span className="text-[14px]" style={{ fontWeight: 760 }}>알림톡 미리보기</span>
          </div>
          <h3 className="mt-5 text-[22px] tracking-[-0.04em] text-[#1E2A24]" style={{ fontWeight: 760 }}>
            [오늘 리포트] 김영숙 어르신
          </h3>
          <p className="mt-3 text-[16px] text-[#317657]" style={{ fontWeight: 760 }}>전반적으로 양호해요</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {["식사 양호", "복약 완료", "수면 7시간", "특이사항 없음"].map((item) => (
              <span key={item} className="rounded-[14px] bg-[#F7F8F5] px-3 py-2 text-[12px] text-[#38443E]">{item}</span>
            ))}
          </div>
          <button className="mt-5 w-full rounded-full bg-[#43A875] px-4 py-3 text-[14px] text-white">자세히 보기</button>
          <p className="mt-4 text-[11px] leading-relaxed text-[#7A8A81]">수신 거부는 시설로 연락해 주세요.</p>
        </div>
      </div>

      <div className="rounded-[24px] border border-[#E1E8E2] bg-white p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] text-[#6A766F]">최근 발송 이력</p>
            <h3 className="mt-1 text-[25px] tracking-[-0.04em] text-[#1E2A24]" style={{ fontWeight: 760 }}>
              발송 상태를 바로 확인
            </h3>
          </div>
          <span className="rounded-full bg-[#EAF1ED] px-3 py-1 text-[12px] text-[#4F7A6A]">42명 예약</span>
        </div>
        <div className="mt-5 space-y-3">
          {sendHistory.map(([name, status]) => (
            <div key={name} className="flex items-center gap-3 rounded-[18px] bg-[#F7F8F5] px-4 py-4">
              <Send className="h-4 w-4 text-[#4F7A6A]" />
              <span className="min-w-0 flex-1 text-[14px] text-[#1E2A24]" style={{ fontWeight: 700 }}>{name}</span>
              <span className={`rounded-full px-3 py-1 text-[11px] ${status === "발송 완료" ? "bg-[#EAF5EE] text-[#317657]" : status === "미열람" ? "bg-[#EEF2F1] text-[#5C6861]" : "bg-[#FFF3E1] text-[#996118]"}`}>
                {status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function HeroShowcase({
  activePreview,
}: {
  activePreview: (typeof previewTabs)[number];
}) {
  if (activePreview.id === "facility") return <FacilityPreview />;
  if (activePreview.id === "family") return <FamilyPreview />;
  if (activePreview.id === "care") return <CarePreview />;
  if (activePreview.id === "support") return <SupportPreview />;
  return <MessagePreview />;
}

export function Hero() {
  const [activeId, setActiveId] = useState(previewTabs[0].id);
  const activePreview =
    previewTabs.find((tab) => tab.id === activeId) ?? previewTabs[0];
  const ActiveIcon = activePreview.icon;

  return (
    <section id="top" className="relative overflow-hidden bg-[#FAFAF7]">
      <div
        data-hero-parallax
        className="pointer-events-none absolute inset-x-0 top-0 h-[640px] bg-[radial-gradient(ellipse_at_top,_rgba(226,239,229,0.76)_0%,_rgba(250,250,247,0)_62%)]"
      />
      <div className="pointer-events-none absolute left-[12%] top-56 h-48 w-48 rounded-full bg-[#E8D8B8]/35 blur-3xl" />
      <div className="pointer-events-none absolute right-[10%] top-40 h-56 w-56 rounded-full bg-[#BFD9CC]/45 blur-3xl" />

      <div className="relative mx-auto max-w-[1280px] px-5 pb-14 pt-14 sm:px-8 md:pt-20">
        <div data-hero-copy className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <span
            data-hero-reveal
            className="inline-flex items-center gap-2 rounded-full border border-[#7FA68F]/25 bg-white px-3.5 py-1.5 text-[12px] tracking-wide text-[#4F7A6A] shadow-[0_12px_40px_-26px_rgba(30,42,36,0.35)]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            요양시설을 위한 AI 소통 플랫폼
          </span>
          <h1
            data-hero-reveal
            className="mt-7 max-w-[820px] tracking-tight text-[#171D1A]"
            style={{
              fontSize: "clamp(46px, 7vw, 86px)",
              lineHeight: 1.02,
              fontWeight: 680,
              letterSpacing: "-0.06em",
            }}
          >
            요양 기록을
            <br />
            안심 소식으로 바꾸는 AI
          </h1>
          <p
            data-hero-reveal
            className="mt-7 max-w-2xl text-[18px] leading-relaxed text-[#5C6861] sm:text-[20px]"
          >
            상담·간호·생활일지를 업로드하면 AI가 정리하고, 실무자는 빠르게
            검토해 보호자에게 전달합니다.
          </p>
          <div
            data-hero-reveal
            className="mt-9 flex flex-wrap items-center justify-center gap-3"
          >
            <a
              href="#guardian"
              className="rounded-full bg-[#1E2A24] px-6 py-3 text-[15px] text-white shadow-[0_16px_32px_-18px_rgba(30,42,36,0.7)] transition-transform hover:scale-[1.02]"
            >
              보호자 페이지
            </a>
            <a
              href="/admin/login"
              className="rounded-full bg-[#F1F2EF] px-6 py-3 text-[15px] text-[#4B5A52] transition-colors hover:bg-white"
            >
              관리자 페이지
            </a>
          </div>
        </div>

        <div
          data-trust-tabs
          className="relative z-20 mx-auto mt-20 flex w-full max-w-[860px] flex-wrap items-center justify-center gap-x-4 gap-y-3 sm:mt-24"
          role="tablist"
          aria-label="예시 화면 선택"
        >
          {previewTabs.map((tab) => {
            const isActive = tab.id === activeId;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls="hero-preview-panel"
                onClick={() => setActiveId(tab.id)}
                className={`group flex items-center gap-2.5 rounded-full px-4 py-2.5 transition-all duration-300 sm:px-5 ${
                  isActive
                    ? "bg-[#1E2A24] text-white shadow-[0_18px_34px_-24px_rgba(30,42,36,0.78)]"
                    : "text-[#1E2A24]/60 hover:bg-white hover:text-[#1E2A24]/85"
                }`}
              >
                <tab.icon className="h-5 w-5" strokeWidth={2.1} />
                <span
                  className="text-[17px] tracking-[-0.03em]"
                  style={{ fontWeight: 680 }}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div data-preview-shell className="relative">
        <div className="relative overflow-hidden bg-[linear-gradient(135deg,#C9E0D3_0%,#E6D7BC_38%,#BFDAD9_68%,#A9B8E7_100%)] px-5 pb-24 pt-16 sm:px-8 sm:pt-20">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(255,255,255,0.48),transparent_28%),radial-gradient(circle_at_76%_14%,rgba(255,255,255,0.34),transparent_32%),linear-gradient(180deg,rgba(250,250,247,0)_0%,rgba(42,75,68,0.08)_100%)]" />
          <div className="pointer-events-none absolute left-[-10%] top-16 h-[360px] w-[520px] rounded-full bg-[#E4C9B3]/35 blur-3xl" />
          <div className="pointer-events-none absolute right-[-10%] top-6 h-[420px] w-[520px] rounded-full bg-[#7790E6]/22 blur-3xl" />
          <div
            data-depth-layer
            className="pointer-events-none absolute left-[6%] top-20 h-64 w-64 rounded-full bg-white/20 blur-3xl"
          />
          <div
            data-depth-layer
            className="pointer-events-none absolute right-[8%] top-36 h-72 w-72 rounded-full bg-[#2D5B4B]/12 blur-3xl"
          />

          <div
            id="hero-preview-panel"
            key={activePreview.id}
            data-hero-showcase
            role="tabpanel"
            className="preview-panel-motion relative z-10 mx-auto max-w-[1120px] overflow-hidden rounded-[30px] border border-white/[0.85] bg-white shadow-[0_46px_120px_-58px_rgba(30,42,36,0.65)]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-black/5 px-5 py-4 sm:px-7">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#151B20]">
                  <span className="h-3.5 w-3.5 rounded-full bg-white" />
                </span>
                <span
                  className="text-[14px] tracking-[-0.02em] text-[#1E2A24]"
                  style={{ fontWeight: 650 }}
                >
                  {activePreview.label}
                </span>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F6F1] text-[#607067]">
                <ActiveIcon className="h-4 w-4" />
              </div>
            </div>

            <HeroShowcase activePreview={activePreview} />
          </div>
        </div>
      </div>
    </section>
  );
}
