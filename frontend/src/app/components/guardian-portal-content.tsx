import {
  CalendarDays,
  ChevronRight,
  ClipboardList,
  FileText,
  ImageIcon,
  Megaphone,
  Phone,
} from "lucide-react";
import { GuardianBottomNav } from "./guardian-bottom-nav";
import { GuardianHeader } from "./guardian-header";
import { GuardianBrandLink } from "./guardian-logo";
import { GuardianNotificationButton } from "./guardian-notification";
import type { GuardianResidentDetailLoadState } from "../hooks/use-guardian-resident-details";
import { DesktopActionCard, MobileFeatureCard, RecentRecords } from "./guardian-portal/portal-action-cards";
import { HeroCarousel, MobileHeroCarousel } from "./guardian-portal/portal-hero";
import { usePortalHomeActions } from "./guardian-portal/use-portal-home-actions";
import { ProgramCalendarPanel } from "./guardian-portal/program-calendar-panel";
import { MobileResidentPicker, ResidentSwitchBar } from "./guardian-portal/resident-pickers";
import {
  GUARDIAN_PORTAL_TEXT,
  TodayRecordNotice,
} from "./guardian-portal/portal-feedback";
import {
  type GuardianPortalDetailSummary,
  type GuardianPortalResident,
} from "../lib/records-api";
type DetailLoadState = GuardianResidentDetailLoadState;

export { GUARDIAN_PORTAL_TEXT } from "./guardian-portal/portal-feedback";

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
  const {
    recordsHref,
    photosHref,
    supportHref,
    insightHref,
    guardianLabel,
    notice,
    handleTodayRecordClick,
  } = usePortalHomeActions({ guardianName, selectedResident, selectedDetails });

  return (
    <div className="hidden min-h-[var(--app-vh)] bg-[#F5F8FB] text-[#101A2E] md:block">
      <TodayRecordNotice message={notice} />
      <GuardianHeader guardianName={guardianName || "보호자"} active="home" variant="wide" />

      <main className="mx-auto w-full max-w-[1560px] space-y-6 px-8 py-6 min-[1640px]:px-0">
        <ResidentSwitchBar
          residents={residents}
          selectedResident={selectedResident}
          selectedResidentId={selectedResidentId}
          onSelect={onSelectResident}
        />

        <HeroCarousel
          guardianLabel={guardianLabel}
          selectedResident={selectedResident}
          selectedDetails={selectedDetails}
          onTodayClick={handleTodayRecordClick}
        />

        <section className="grid grid-cols-4 gap-4">
            <DesktopActionCard
              icon={ClipboardList}
              title="오늘 기록"
              onClick={handleTodayRecordClick}
              tone="green"
            />
            <DesktopActionCard
              icon={ImageIcon}
              title="사진"
              href={photosHref}
              tone="gold"
            />
            <DesktopActionCard
              icon={Phone}
              title="전화 문의"
              href={supportHref}
              tone="blue"
            />
            <DesktopActionCard
              icon={FileText}
              title="변화 리포트"
              href={insightHref}
              tone="green"
            />
        </section>

        <section className="grid gap-6 min-[1280px]:grid-cols-[minmax(0,1fr)_430px]">
            <section id="recent-records" className="rounded-[14px] border border-[#C6D1DE] bg-white p-5 shadow-[0_18px_44px_-40px_rgba(15,34,62,0.38)]">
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

            <ProgramCalendarPanel selectedResident={selectedResident} />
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
  const {
    recordsHref,
    photosHref,
    insightHref,
    supportHref,
    guardianLabel,
    todayDetail,
    notice,
    handleTodayRecordClick,
  } = usePortalHomeActions({ guardianName, selectedResident, selectedDetails });

  return (
    <div className="min-h-[var(--app-vh)] bg-[#F5F8FB] text-[#101A2E] md:hidden">
      <TodayRecordNotice message={notice} />
      <main className="mx-auto min-h-[var(--app-vh)] w-full max-w-[430px] px-4 pb-28 pt-4">
        <header className="flex h-12 items-center justify-between">
          <GuardianBrandLink className="gap-2" textClassName="text-[24px] text-[#0C1E39]" />
          <div className="flex items-center gap-2">
            <GuardianNotificationButton />
          </div>
        </header>

        <MobileResidentPicker
          residents={residents}
          selectedResident={selectedResident}
          selectedResidentId={selectedResidentId}
          onSelect={onSelectResident}
        />

        <section className="mt-3 overflow-hidden rounded-[14px] border border-[#C6D1DE] bg-white text-[#101A2E] shadow-[0_16px_40px_-32px_rgba(15,34,62,0.36)]">
          <button type="button" onClick={handleTodayRecordClick} className="flex min-h-[62px] w-full items-center gap-3 px-5 text-left">
            <Megaphone className="h-6 w-6 text-[#5267A6]" />
            <span className="text-[18px]" style={{ fontWeight: 850 }}>
              알림
            </span>
            <span className="ml-auto min-w-0 flex-1 truncate text-right text-[15px] text-[#344054]">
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

      <GuardianBottomNav active="home" />
    </div>
  );
}
