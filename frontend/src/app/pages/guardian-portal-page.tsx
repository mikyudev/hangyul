import {
  GUARDIAN_PORTAL_TEXT,
  GuardianPortalDesktop,
  GuardianPortalMobile,
} from "../components/guardian-portal-content";
import { useGuardianResidentDetails } from "../hooks/use-guardian-resident-details";
export function GuardianPortalPage() {
  const {
    guardianName,
    residents,
    selectedResident,
    selectedResidentId,
    selectedDetails,
    loadState: detailState,
    errorMessage: detailError,
    setSelectedResidentId,
  } = useGuardianResidentDetails({
    residentErrorMessage: GUARDIAN_PORTAL_TEXT.errResidents,
    detailErrorMessage: GUARDIAN_PORTAL_TEXT.errDetails,
  });

  return (
    <>
      <GuardianPortalDesktop
        guardianName={guardianName}
        residents={residents}
        selectedResident={selectedResident}
        selectedResidentId={selectedResidentId}
        selectedDetails={selectedDetails}
        detailState={detailState}
        detailError={detailError}
        onSelectResident={setSelectedResidentId}
      />
      <GuardianPortalMobile
        guardianName={guardianName}
        residents={residents}
        selectedResident={selectedResident}
        selectedResidentId={selectedResidentId}
        selectedDetails={selectedDetails}
        detailState={detailState}
        detailError={detailError}
        onSelectResident={setSelectedResidentId}
      />
    </>
  );
}
