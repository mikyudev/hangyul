import type { GuardianPortalResident } from "../lib/records-api";
import { getResidentFacilityLabel } from "../lib/guardian-resident-utils";

type GuardianResidentTabsProps = {
  residents: GuardianPortalResident[];
  selectedResidentId: number | null;
  onSelect: (residentId: number) => void;
  className?: string;
};

export function GuardianResidentTabs({
  residents,
  selectedResidentId,
  onSelect,
  className = "",
}: GuardianResidentTabsProps) {
  return (
    <div className={`flex gap-2 overflow-x-auto py-3 ${className}`}>
      {residents.map((resident) => {
        const selected = resident.residentId === selectedResidentId;
        const facilityLabel = getResidentFacilityLabel(resident);
        return (
          <button
            key={resident.residentId}
            type="button"
            onClick={() => onSelect(resident.residentId)}
            className={`min-h-[46px] shrink-0 rounded-[9px] border px-5 text-[15px] transition ${
              selected
                ? "border-[#23734F] bg-[#23734F] text-white shadow-[0_14px_24px_-20px_rgba(35,115,79,0.8)]"
                : "border-[#C7D1DE] bg-white text-[#2D3A4D] hover:border-[#23734F] hover:bg-[#F7FAF8]"
            }`}
            style={{ fontWeight: 820 }}
          >
            {resident.residentName}
            {facilityLabel ? (
              <span className={selected ? "ml-2 text-white/78" : "ml-2 text-[#66758A]"}>
                {facilityLabel}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
