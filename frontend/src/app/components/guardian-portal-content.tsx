import {
  CalendarDays,
  ChevronRight,
  ClipboardList,
  FileText,
  Heart,
  ImageIcon,
  Leaf,
  Megaphone,
  Phone,
  UserRound,
} from "lucide-react";
import { useEffect, useMemo, useState, type TouchEvent } from "react";
import { GuardianBottomNav } from "./guardian-bottom-nav";
import { GuardianHeader } from "./guardian-header";
import { GuardianBrandLink } from "./guardian-logo";
import { GuardianNotificationButton } from "./guardian-notification";
import type { GuardianResidentDetailLoadState } from "../hooks/use-guardian-resident-details";
import {
  formatDateKey,
  formatTodayFull as formatToday,
} from "../lib/guardian-date-utils";
import { GUARDIAN_ROUTES } from "../lib/guardian-routes";
import { buildGuardianDetailHref, getResidentFacilityLabel } from "../lib/guardian-resident-utils";
import { DesktopActionCard, MobileFeatureCard, RecentRecords } from "./guardian-portal/portal-action-cards";
import { ProgramCalendarPanel } from "./guardian-portal/program-calendar-panel";
import { MobileResidentPicker, ResidentSwitchBar } from "./guardian-portal/resident-pickers";
import {
  GUARDIAN_PORTAL_TEXT,
  getGuardianLabel,
  TodayRecordNotice,
  useTemporaryNotice,
} from "./guardian-portal/portal-feedback";
import {
  type GuardianPortalDetailSummary,
  type GuardianPortalResident,
} from "../lib/records-api";
type DetailLoadState = GuardianResidentDetailLoadState;
const HERO_ROTATE_MS = 5000;

export { GUARDIAN_PORTAL_TEXT } from "./guardian-portal/portal-feedback";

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
            {selectedResident ? getResidentFacilityLabel(selectedResident) : "연결 어르신"}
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
          <div className="relative z-10 max-w-[calc(100%-150px)] min-[390px]:max-w-[210px]">
            <p className="text-[16px] text-[#3F8B61]" style={{ fontWeight: 760 }}>
              {guardianLabel},
            </p>
            <h1 className="mt-2 break-keep text-[25px] leading-tight min-[390px]:text-[28px]" style={{ fontWeight: 930 }}>
              오늘의 어르신
              <br />
              소식이 도착했어요!
            </h1>
            <button
              type="button"
              onClick={onTodayClick}
              className="mt-8 inline-flex h-[50px] items-center gap-2 rounded-[12px] bg-[#43A873] px-4 text-[17px] text-white shadow-[0_16px_30px_-22px_rgba(34,126,80,0.7)] min-[390px]:h-[52px] min-[390px]:gap-3 min-[390px]:px-5 min-[390px]:text-[18px]"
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
            className="absolute bottom-10 right-2 h-[140px] w-[140px] object-contain drop-shadow-[0_18px_30px_rgba(17,44,35,0.18)] min-[390px]:bottom-8 min-[390px]:h-[160px] min-[390px]:w-[160px]"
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

export function GuardianPortalDesktop({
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
  const recordsHref = GUARDIAN_ROUTES.records;
  const photosHref = GUARDIAN_ROUTES.photos;
  const todayDetail = selectedDetails.find((detail) => detail.recordDate === formatDateKey()) ?? null;
  const insightHref = GUARDIAN_ROUTES.insights;
  const supportHref = GUARDIAN_ROUTES.support;
  const guardianLabel = getGuardianLabel(guardianName);
  const { notice, showNotice } = useTemporaryNotice();
  const handleTodayRecordClick = () => {
    if (selectedResident && todayDetail) {
      window.location.href = buildGuardianDetailHref(selectedResident, todayDetail);
      return;
    }
    showNotice("오늘 발송된 기록이 아직 없습니다.");
  };

  return (
    <div className="hidden min-h-[var(--app-vh)] bg-white text-[#101A2E] md:block">
      <TodayRecordNotice message={notice} />
      <GuardianHeader guardianName={guardianName || "보호자"} active="home" variant="wide" />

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
              onClick={handleTodayRecordClick}
              tone="green"
            />
            <DesktopActionCard
              icon={ImageIcon}
              title="사진 모아보기"
              href={photosHref}
              tone="gold"
            />
            <DesktopActionCard
              icon={Phone}
              title="전화 문의"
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
      </main>
    </div>
  );
}

export function GuardianPortalMobile({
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
  const recordsHref = GUARDIAN_ROUTES.records;
  const photosHref = GUARDIAN_ROUTES.photos;
  const todayDetail = selectedDetails.find((detail) => detail.recordDate === formatDateKey()) ?? null;
  const insightHref = GUARDIAN_ROUTES.insights;
  const supportHref = GUARDIAN_ROUTES.support;
  const guardianLabel = getGuardianLabel(guardianName);
  const { notice, showNotice } = useTemporaryNotice();
  const handleTodayRecordClick = () => {
    if (selectedResident && todayDetail) {
      window.location.href = buildGuardianDetailHref(selectedResident, todayDetail);
      return;
    }
    showNotice("오늘 발송된 기록이 아직 없습니다.");
  };

  return (
    <div className="min-h-[var(--app-vh)] bg-[#071D36] text-white md:hidden">
      <TodayRecordNotice message={notice} />
      <main className="mx-auto min-h-[var(--app-vh)] w-full max-w-[430px] px-4 pb-28 pt-5">
        <header className="flex h-12 items-center justify-between">
          <GuardianBrandLink dark className="gap-2" textClassName="text-[24px] text-white" />
          <div className="flex items-center gap-2">
            <GuardianNotificationButton dark />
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
          <MobileFeatureCard icon={FileText} title="변화 리포트" href={insightHref} tone="green" />
          <MobileFeatureCard icon={ImageIcon} title="사진 확인" href={photosHref} tone="gold" />
          <MobileFeatureCard icon={Phone} title="전화 문의" href={supportHref} tone="blue" />
          <MobileFeatureCard icon={FileText} title="기록 보기" href={recordsHref} tone="purple" />
        </section>
      </main>

      <GuardianBottomNav active="home" dark />
    </div>
  );
}
