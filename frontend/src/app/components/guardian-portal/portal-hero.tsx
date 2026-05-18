import { useEffect, useMemo, useState, type TouchEvent } from "react";
import {
  Activity,
  CalendarDays,
  Camera,
  ChevronRight,
  ClipboardList,
  Megaphone,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { formatTodayFull as formatToday } from "../../lib/guardian-date-utils";
import { getResidentFacilityLabel } from "../../lib/guardian-resident-utils";
import { GUARDIAN_ROUTES } from "../../lib/guardian-routes";
import type { GuardianPortalDetailSummary, GuardianPortalResident } from "../../lib/records-api";

const HERO_ROTATE_MS = 6000;

type HeroSlide = {
  eyebrow: string;
  title: string;
  description: string;
  actionLabel: string;
  href?: string;
  onClick?: () => void;
  icon: LucideIcon;
  tone: "green" | "blue" | "gold";
};

const slideToneClassNames: Record<HeroSlide["tone"], string> = {
  green: "border-[#B7D9C7] bg-[#F3FAF6] text-[#23734F]",
  blue: "border-[#BFD0E6] bg-[#F3F7FC] text-[#1D67A8]",
  gold: "border-[#E5CD83] bg-[#FFF9E8] text-[#946B00]",
};

function HeroSummaryCards({
  selectedResident,
  selectedDetails,
}: {
  selectedResident: GuardianPortalResident | null;
  selectedDetails: GuardianPortalDetailSummary[];
}) {
  const facilityLabel = getResidentFacilityLabel(selectedResident);
  const cards = [
    {
      icon: CalendarDays,
      label: "오늘 날짜",
      value: formatToday(),
      tone: "text-[#23734F]",
    },
    {
      icon: Megaphone,
      label: "도착 기록",
      value: `새 소식 ${selectedDetails.length}건`,
      tone: "text-[#C08400]",
    },
    {
      icon: UserRound,
      label: facilityLabel || "연결 어르신",
      value: selectedResident?.residentName ?? "어르신 선택",
      tone: "text-[#23734F]",
    },
  ];

  return (
    <div className="mt-7 grid max-w-[760px] grid-cols-3 gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className="min-w-0 rounded-[10px] border border-[#D8E1EC] bg-white px-4 py-3 shadow-[0_18px_38px_-34px_rgba(15,34,62,0.5)]">
            <div className="flex items-center gap-3">
              <Icon className={`h-6 w-6 shrink-0 ${card.tone}`} />
              <span className="min-w-0">
                <span className="block truncate text-[16px] leading-snug text-[#07162E]" style={{ fontWeight: 870 }}>
                  {card.value}
                </span>
                <span className="mt-0.5 block truncate text-[13px] text-[#66758A]">{card.label}</span>
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ServiceVisual({ activeSlide }: { activeSlide: number }) {
  return (
    <div className="relative h-[250px] w-[360px]" aria-hidden="true">
      <div className="absolute right-0 top-0 h-[220px] w-[220px] rounded-full bg-[#DFF0E7]" />
      <div className="absolute bottom-7 left-1 h-[128px] w-[260px] rounded-[18px] border border-[#D8E1EC] bg-white/92 p-4 shadow-[0_24px_55px_-38px_rgba(15,34,62,0.48)]">
        <div className="flex items-center gap-2 text-[13px] text-[#66758A]" style={{ fontWeight: 780 }}>
          <Activity className="h-4 w-4 text-[#23734F]" />
          한눈에 보는 오늘의 요약
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[72, 86, 58].map((height, index) => (
            <span key={index} className="flex h-16 items-end rounded-[8px] bg-[#F2F6FA] px-1.5 pb-1.5">
              <span
                className={`w-full rounded-[5px] ${index === activeSlide ? "bg-[#23734F]" : "bg-[#B7C7D9]"}`}
                style={{ height: `${height}%` }}
              />
            </span>
          ))}
        </div>
      </div>
      <img
        src="/icons/hangyeol-app.png"
        alt=""
        className="absolute bottom-0 right-12 h-[210px] w-[210px] object-contain drop-shadow-[0_22px_32px_rgba(17,44,35,0.16)]"
      />
    </div>
  );
}

function HeroAction({ slide }: { slide: HeroSlide }) {
  const className = "inline-flex h-12 items-center justify-center gap-2 rounded-[9px] bg-[#071D36] px-5 text-[15px] text-white transition hover:bg-[#102B4D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23734F]";
  const content = (
    <>
      {slide.actionLabel}
      <ChevronRight className="h-4 w-4" />
    </>
  );

  if (slide.onClick) {
    return (
      <button type="button" onClick={slide.onClick} className={className} style={{ fontWeight: 850 }}>
        {content}
      </button>
    );
  }

  return (
    <a href={slide.href} className={className} style={{ fontWeight: 850 }}>
      {content}
    </a>
  );
}

export function HeroCarousel({
  guardianLabel,
  selectedResident,
  selectedDetails,
  onTodayClick,
}: {
  guardianLabel: string;
  selectedResident: GuardianPortalResident | null;
  selectedDetails: GuardianPortalDetailSummary[];
  onTodayClick: () => void;
}) {
  const [activeSlide, setActiveSlide] = useState(0);

  const slides = useMemo<HeroSlide[]>(
    () => [
      {
        eyebrow: `${guardianLabel},`,
        title: "오늘 도착한 어르신 소식을 확인하세요",
        description: "식사, 건강, 활동 기록을 보호자님이 이해하기 쉬운 흐름으로 정리했습니다.",
        actionLabel: "오늘 기록 보기",
        onClick: onTodayClick,
        icon: ClipboardList,
        tone: "green",
      },
      {
        eyebrow: "사진 모아보기",
        title: "시설에서 보낸 사진을 날짜별로 모아보세요",
        description: "받은 사진을 갤러리처럼 확인하고, 관련 기록으로 바로 이동할 수 있습니다.",
        actionLabel: "사진 확인하기",
        href: GUARDIAN_ROUTES.photos,
        icon: Camera,
        tone: "gold",
      },
      {
        eyebrow: "프로그램 일정",
        title: "이번 달 프로그램 일정을 한눈에 확인하세요",
        description: "일정이 등록된 날짜를 달력에서 확인하고 상세 내용을 살펴볼 수 있습니다.",
        actionLabel: "일정 확인하기",
        href: GUARDIAN_ROUTES.programs,
        icon: CalendarDays,
        tone: "blue",
      },
    ],
    [guardianLabel, onTodayClick],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, HERO_ROTATE_MS);

    return () => window.clearTimeout(timer);
  }, [activeSlide, slides.length]);

  const slide = slides[activeSlide] ?? slides[0];
  const Icon = slide.icon;

  return (
    <section
      className="relative overflow-hidden rounded-[14px] border border-[#C8D3DF] bg-[linear-gradient(102deg,#FFFFFF_0%,#F7FAF8_52%,#EEF7F2_100%)] px-10 py-9 shadow-[0_24px_70px_-58px_rgba(15,34,62,0.55)]"
      aria-roledescription="carousel"
      aria-label="보호자 홈 주요 안내"
    >
      <div className="absolute right-10 top-7 z-20 flex gap-2" aria-label="배너 선택">
        {slides.map((item, index) => {
          const selected = index === activeSlide;
          return (
            <button
              key={item.title}
              type="button"
              onClick={() => setActiveSlide(index)}
              className={`h-8 min-w-8 rounded-full border px-2 text-[13px] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23734F] ${
                selected ? "border-[#071D36] bg-[#071D36] text-white" : "border-[#D5DEE9] bg-white text-[#66758A] hover:border-[#23734F]"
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

      <div className="grid min-h-[292px] grid-cols-[minmax(0,1fr)_380px] items-center gap-8">
        <div key={activeSlide} className="min-w-0">
          <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[14px] ${slideToneClassNames[slide.tone]}`} style={{ fontWeight: 850 }}>
            <Icon className="h-4 w-4" />
            {slide.eyebrow}
          </span>
          <h1 className="mt-5 max-w-[760px] break-keep text-[44px] leading-[1.12] text-[#07162E]" style={{ fontWeight: 920 }}>
            {slide.title}
          </h1>
          <p className="mt-4 max-w-[720px] break-keep text-[18px] leading-relaxed text-[#354258]">
            {slide.description}
          </p>
          <div className="mt-6 flex items-center gap-3">
            <HeroAction slide={slide} />
            <a href={GUARDIAN_ROUTES.records} className="inline-flex h-12 items-center justify-center rounded-[9px] border border-[#C8D3DF] bg-white px-5 text-[15px] text-[#17233C] hover:bg-[#F7FAFC]" style={{ fontWeight: 830 }}>
              전체 기록
            </a>
          </div>

          <HeroSummaryCards selectedResident={selectedResident} selectedDetails={selectedDetails} />
        </div>

        <ServiceVisual activeSlide={activeSlide} />
      </div>
    </section>
  );
}

export function MobileHeroCarousel({
  guardianLabel,
  onTodayClick,
}: {
  guardianLabel: string;
  onTodayClick: () => void;
}) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const slides = [
    {
      title: "오늘의 어르신 소식이 도착했어요",
      action: "오늘 기록 보기",
      onClick: onTodayClick,
      icon: ClipboardList,
      tone: "bg-[#EAF5EF] text-[#23734F]",
    },
    {
      title: "받은 사진을 한곳에서 확인하세요",
      action: "사진 보기",
      href: GUARDIAN_ROUTES.photos,
      icon: Camera,
      tone: "bg-[#FFF3CB] text-[#946B00]",
    },
    {
      title: "이번 달 프로그램 일정을 확인하세요",
      action: "일정 보기",
      href: GUARDIAN_ROUTES.programs,
      icon: CalendarDays,
      tone: "bg-[#E7F0FC] text-[#1D67A8]",
    },
  ];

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
      className="mt-4 overflow-hidden"
      aria-roledescription="carousel"
      aria-label="보호자 모바일 안내 배너"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="flex transition-transform duration-500 ease-out" style={{ transform: `translateX(-${activeSlide * 100}%)` }}>
        {slides.map((slide, index) => {
          const Icon = slide.icon;
          const content = (
            <>
              {slide.action}
              <ChevronRight className="h-5 w-5" />
            </>
          );
          return (
            <article
              key={slide.title}
              className="relative min-h-[232px] w-full shrink-0 overflow-hidden rounded-[16px] border border-[#C8D3DF] bg-[linear-gradient(125deg,#FFFFFF_0%,#F8FCFA_56%,#EEF8F2_100%)] px-5 pb-5 pt-5 text-[#101A2E] shadow-[0_18px_48px_-36px_rgba(15,34,62,0.45)]"
            >
              <div className="relative z-10 max-w-[205px]">
                <span className={`inline-flex h-9 items-center gap-2 rounded-full px-3 text-[13px] ${slide.tone}`} style={{ fontWeight: 850 }}>
                  <Icon className="h-4 w-4" />
                  {index === 0 ? guardianLabel : "한결"}
                </span>
                <h1 className="mt-4 break-keep text-[27px] leading-tight" style={{ fontWeight: 920 }}>
                  {slide.title}
                </h1>
                {slide.onClick ? (
                  <button
                    type="button"
                    onClick={slide.onClick}
                    className="mt-6 inline-flex h-12 items-center gap-2 rounded-[11px] bg-[#23734F] px-4 text-[16px] text-white"
                    style={{ fontWeight: 850 }}
                  >
                    {content}
                  </button>
                ) : (
                  <a
                    href={slide.href}
                    className="mt-6 inline-flex h-12 items-center gap-2 rounded-[11px] bg-[#23734F] px-4 text-[16px] text-white"
                    style={{ fontWeight: 850 }}
                  >
                    {content}
                  </a>
                )}
              </div>
              <img
                src="/icons/hangyeol-app.png"
                alt=""
                className="absolute bottom-4 right-0 h-[132px] w-[132px] object-contain drop-shadow-[0_18px_28px_rgba(17,44,35,0.16)] min-[390px]:right-2 min-[390px]:h-[148px] min-[390px]:w-[148px]"
              />
            </article>
          );
        })}
      </div>

      <div className="mt-3 flex justify-center gap-1.5">
        {slides.map((slide, slideIndex) => (
          <button
            key={slide.title}
            type="button"
            onClick={() => setActiveSlide(slideIndex)}
            className={`h-1.5 rounded-full transition-all ${
              activeSlide === slideIndex ? "w-6 bg-[#071D36]" : "w-1.5 bg-[#C7D1DE]"
            }`}
            aria-label={`${slideIndex + 1}번 배너 보기`}
            aria-pressed={activeSlide === slideIndex}
          />
        ))}
      </div>
    </section>
  );
}
