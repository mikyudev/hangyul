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
import {
  formatDateKey,
} from "../lib/guardian-date-utils";
import { GUARDIAN_ROUTES } from "../lib/guardian-routes";
import { buildGuardianDetailHref } from "../lib/guardian-resident-utils";
import { DesktopActionCard, MobileFeatureCard, RecentRecords } from "./guardian-portal/portal-action-cards";
import { HeroCarousel, MobileHeroCarousel } from "./guardian-portal/portal-hero";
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
