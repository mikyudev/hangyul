import { formatDateKey } from "../../lib/guardian-date-utils";
import { GUARDIAN_ROUTES } from "../../lib/guardian-routes";
import { buildGuardianDetailHref } from "../../lib/guardian-resident-utils";
import type { GuardianPortalDetailSummary, GuardianPortalResident } from "../../lib/records-api";
import { getGuardianLabel, useTemporaryNotice } from "./portal-feedback";

const NO_TODAY_RECORD_NOTICE = "오늘 발송된 기록이 아직 없습니다.";

export function usePortalHomeActions({
  guardianName,
  selectedResident,
  selectedDetails,
}: {
  guardianName: string;
  selectedResident: GuardianPortalResident | null;
  selectedDetails: GuardianPortalDetailSummary[];
}) {
  const todayDetail = selectedDetails.find((detail) => detail.recordDate === formatDateKey()) ?? null;
  const { notice, showNotice } = useTemporaryNotice();

  const handleTodayRecordClick = () => {
    if (selectedResident && todayDetail) {
      window.location.href = buildGuardianDetailHref(selectedResident, todayDetail);
      return;
    }

    showNotice(NO_TODAY_RECORD_NOTICE);
  };

  return {
    recordsHref: GUARDIAN_ROUTES.records,
    photosHref: GUARDIAN_ROUTES.photos,
    insightHref: GUARDIAN_ROUTES.insights,
    supportHref: GUARDIAN_ROUTES.support,
    guardianLabel: getGuardianLabel(guardianName),
    todayDetail,
    notice,
    handleTodayRecordClick,
  };
}
