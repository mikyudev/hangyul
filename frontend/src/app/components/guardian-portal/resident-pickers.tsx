import { useState } from "react";
import { ChevronDown, UserRound } from "lucide-react";
import { GuardianEmptyMessage } from "../guardian-empty-message";
import { getResidentFacilityLabel } from "../../lib/guardian-resident-utils";
import type { GuardianPortalResident } from "../../lib/records-api";

export function ResidentSwitchBar({
  residents,
  selectedResident,
  selectedResidentId,
  onSelect,
}: {
  residents: GuardianPortalResident[];
  selectedResident: GuardianPortalResident | null;
  selectedResidentId: number | null;
  onSelect: (residentId: number) => void;
}) {
  return (
    <section className="rounded-[14px] border border-[#D8E1EC] bg-white p-3 shadow-[0_16px_40px_-36px_rgba(15,34,62,0.38)]">
      <div className="flex flex-wrap items-center gap-2">
        {residents.length > 0 ? (
          residents.map((resident) => {
            const selected = resident.residentId === selectedResidentId;
            const facilityLabel = getResidentFacilityLabel(resident);
            return (
              <button
                key={resident.residentId}
                type="button"
                onClick={() => onSelect(resident.residentId)}
                className={`min-h-[46px] rounded-[9px] border px-5 text-[15px] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23734F] ${
                  selected
                    ? "border-[#23734F] bg-[#23734F] text-white shadow-[0_14px_24px_-20px_rgba(35,115,79,0.8)]"
                    : "border-[#C7D1DE] bg-white text-[#2D3A4D] hover:border-[#23734F] hover:bg-[#F7FAF8]"
                }`}
                style={{ fontWeight: 820 }}
              >
                {resident.residentName}
                {facilityLabel ? (
                  <span className={selected ? "ml-2 text-white/80" : "ml-2 text-[#66758A]"}>
                    {facilityLabel}
                  </span>
                ) : null}
              </button>
            );
          })
        ) : (
          <GuardianEmptyMessage className="inline-flex border-[#C7D1DE] text-[#596779]" size="inline">
            연결된 어르신 정보를 불러오는 중입니다.
          </GuardianEmptyMessage>
        )}
      </div>
    </section>
  );
}

export function MobileResidentPicker({
  residents,
  selectedResident,
  selectedResidentId,
  onSelect,
}: {
  residents: GuardianPortalResident[];
  selectedResident: GuardianPortalResident | null;
  selectedResidentId: number | null;
  onSelect: (residentId: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const canSelect = residents.length > 1;

  return (
    <section className="mt-3">
      <button
        type="button"
        onClick={() => {
          if (canSelect) setOpen((current) => !current);
        }}
        className="flex min-h-[72px] w-full items-center gap-3 rounded-[14px] border border-[#C6D1DE] bg-white px-4 text-left text-[#101A2E] shadow-[0_16px_40px_-32px_rgba(15,34,62,0.42)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BEE6CC]"
        aria-expanded={canSelect ? open : undefined}
        aria-label="어르신 선택"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#E1F1E8] text-[#23734F]">
          <UserRound className="h-7 w-7" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="mt-0.5 block truncate text-[22px] leading-tight text-[#07162E]" style={{ fontWeight: 900 }}>
            {selectedResident?.residentName ?? "어르신 선택"}
          </span>
          {selectedResident && getResidentFacilityLabel(selectedResident) ? (
            <span className="mt-0.5 block truncate text-[13px] text-[#6B7585]">
              {getResidentFacilityLabel(selectedResident)}
            </span>
          ) : null}
        </span>
        {canSelect ? (
          <ChevronDown className={`h-5 w-5 shrink-0 text-[#526072] transition ${open ? "rotate-180" : ""}`} />
        ) : null}
      </button>

      {canSelect && open ? (
        <div className="mt-2 grid gap-2 rounded-[12px] border border-[#BFCBDA] bg-white p-2 text-[#101A2E] shadow-[0_18px_40px_-28px_rgba(0,0,0,0.32)]">
          {residents.map((resident) => {
            const selected = resident.residentId === selectedResidentId;
            const facilityLabel = getResidentFacilityLabel(resident);
            return (
              <button
                key={resident.residentId}
                type="button"
                onClick={() => {
                  onSelect(resident.residentId);
                  setOpen(false);
                }}
                className={`flex min-h-[54px] items-center justify-between rounded-[9px] px-4 text-left transition ${
                  selected
                    ? "bg-[#23734F] text-white shadow-[0_12px_22px_-18px_rgba(35,115,79,0.85)]"
                    : "bg-[#F7FAFC] text-[#18253A] hover:bg-[#EDF5F0]"
                }`}
                style={{ fontWeight: selected ? 880 : 760 }}
              >
                <span className="text-[17px]">{resident.residentName}</span>
                {facilityLabel ? (
                  <span className={`text-[13px] ${selected ? "text-white/78" : "text-[#66758A]"}`}>
                    {facilityLabel}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
