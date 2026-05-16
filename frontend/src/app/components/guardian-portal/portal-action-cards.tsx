import { ChevronRight } from "lucide-react";
import type { ComponentType } from "react";
import { GuardianErrorAlert } from "../guardian-alert";
import type { GuardianResidentDetailLoadState } from "../../hooks/use-guardian-resident-details";
import { formatRecordDateParts as formatRecordDate } from "../../lib/guardian-date-utils";
import { buildGuardianDetailHref } from "../../lib/guardian-resident-utils";
import type { GuardianPortalDetailSummary, GuardianPortalResident } from "../../lib/records-api";
import { GUARDIAN_PORTAL_TEXT } from "./portal-feedback";

type DetailLoadState = GuardianResidentDetailLoadState;
type IconType = ComponentType<{ className?: string }>;

export function DesktopActionCard({
  icon: Icon,
  title,
  href,
  onClick,
  tone,
}: {
  icon: IconType;
  title: string;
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

  const cardClassName = `group grid min-h-[118px] grid-cols-[72px_1fr_42px] items-center gap-5 rounded-[8px] border p-6 text-left shadow-none transition hover:-translate-y-0.5 hover:shadow-[0_18px_42px_-38px_rgba(20,35,58,0.42)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23734F] ${toneClass.card}`;
  const content = (
    <>
      <span className={`flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-[10px] ${toneClass.icon}`}>
        <Icon className="h-9 w-9" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[23px] text-[#101A2E]" style={{ fontWeight: 900 }}>
          {title}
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

export function MobileFeatureCard({
  id,
  icon: Icon,
  title,
  href,
  tone,
}: {
  id?: string;
  icon: IconType;
  title: string;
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
      className="flex min-h-[148px] flex-col items-center justify-center rounded-[12px] border border-[#C6D1DE] bg-white px-3 text-center shadow-[0_16px_42px_-32px_rgba(0,0,0,0.45)]"
    >
      <span className={`flex h-[74px] w-[74px] items-center justify-center rounded-full ${toneClass}`}>
        <Icon className="h-9 w-9" />
      </span>
      <span className="mt-4 text-[21px] leading-tight text-[#101A2E]" style={{ fontWeight: 900 }}>
        {title}
      </span>
    </a>
  );
}

export function RecentRecords({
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
        {GUARDIAN_PORTAL_TEXT.loading}
      </p>
    );
  }

  if (detailState === "error") {
    return <GuardianErrorAlert message={detailError} className="rounded-[12px]" />;
  }

  if (!selectedResident) {
    return (
      <p className={`rounded-[12px] border border-[#E0E6EE] p-5 text-[15px] text-[#526072] ${emptyTextClass}`}>
        {GUARDIAN_PORTAL_TEXT.emptyResidents}
      </p>
    );
  }

  if (details.length === 0) {
    return (
      <p className={`rounded-[12px] border border-[#E0E6EE] p-5 text-[15px] text-[#526072] ${emptyTextClass}`}>
        {GUARDIAN_PORTAL_TEXT.emptyDetails}
      </p>
    );
  }

  return (
    <ul className="space-y-0">
      {details.slice(0, 4).map((detail) => {
        const date = formatRecordDate(detail.recordDate);
        const href = buildGuardianDetailHref(selectedResident, detail);

        return (
          <li key={detail.detailId} className="border-b border-[#E3E8EF] last:border-b-0">
            <a
              href={href}
              className="flex min-h-[58px] items-center gap-3 px-4 py-2.5 transition hover:bg-[#F7FAFC] max-sm:px-3"
            >
              <span className="min-w-0 flex-1 truncate text-[16px] text-[#101A2E]" style={{ fontWeight: 840 }}>
                {date.documentTitle}
              </span>
              <span
                className="inline-flex h-9 items-center gap-1 rounded-[8px] border border-[#DCE3EC] bg-white px-3 text-[14px] text-[#13233C] max-sm:h-8 max-sm:w-8 max-sm:justify-center max-sm:px-0"
                style={{ fontWeight: 800 }}
              >
                <span className="max-sm:hidden">자세히 보기</span>
                <ChevronRight className="h-4 w-4" />
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
