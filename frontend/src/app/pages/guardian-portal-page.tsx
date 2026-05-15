import { ChevronRight, Home } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  listGuardianPortalDetails,
  listGuardianPortalResidents,
  type GuardianPortalDetailSummary,
  type GuardianPortalResident,
} from "../lib/records-api";

type DetailLoadState = "idle" | "loading" | "ready" | "error";

const UI_TEXT = {
  titleTop: "\uD55C\uACB0 \uBCF4\uD638\uC790",
  titleMain: "\uB0B4 \uC5B4\uB974\uC2E0 \uAE30\uB85D",
  residentSelect: "\uC5B4\uB974\uC2E0 \uC120\uD0DD",
  detailList: "\uC0C1\uC138 \uAE30\uB85D",
  loading: "\uAE30\uB85D\uC744 \uBD88\uB7EC\uC624\uB294 \uC911\uC785\uB2C8\uB2E4.",
  errResidents:
    "\uC5F0\uACB0\uB41C \uC5B4\uB974\uC2E0 \uC815\uBCF4\uB97C \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.",
  errDetails:
    "\uC0C1\uC138 \uAE30\uB85D \uBAA9\uB85D\uC744 \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.",
  emptyResidents:
    "\uD604\uC7AC \uC5F0\uACB0\uB41C \uC5B4\uB974\uC2E0\uC774 \uC5C6\uC2B5\uB2C8\uB2E4. \uC2DC\uC124 \uAD00\uB9AC\uC790\uC5D0\uAC8C \uBB38\uC758\uD574 \uC8FC\uC138\uC694.",
  emptyDetails:
    "\uD45C\uC2DC\uD560 \uC0C1\uC138 \uAE30\uB85D\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.",
  recordIdPrefix: "\uAE30\uB85D ID",
  footer:
    "\uC2DC\uC124\uC5D0\uC11C \uBC1C\uC1A1\uB41C \uC2B9\uC778 \uAE30\uB85D\uB9CC \uD45C\uC2DC\uB429\uB2C8\uB2E4. \uC870\uD68C \uAD8C\uD55C\uC740 \uBCF4\uD638\uC790 \uBCF8\uC778 \uACC4\uC815\uC5D0 \uC5F0\uACB0\uB41C \uC5B4\uB974\uC2E0\uC73C\uB85C \uC81C\uD55C\uB429\uB2C8\uB2E4.",
} as const;

function formatRecordDate(dateText: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateText);
  if (!match) return dateText;
  return `${match[1]}.${match[2]}.${match[3]}`;
}

function buildDetailHref(
  residentId: number,
  detailId: number,
  facilityId: number,
): string {
  const search = new URLSearchParams({ facilityId: String(facilityId) });
  return `/guardian/portal/residents/${residentId}/details/${detailId}?${search.toString()}`;
}

export function GuardianPortalPage() {
  const [residents, setResidents] = useState<GuardianPortalResident[]>([]);
  const [selectedResidentId, setSelectedResidentId] = useState<number | null>(null);
  const [detailState, setDetailState] = useState<DetailLoadState>("idle");
  const [detailError, setDetailError] = useState("");
  const [detailsByResidentId, setDetailsByResidentId] = useState<
    Record<number, GuardianPortalDetailSummary[]>
  >({});

  useEffect(() => {
    let cancelled = false;
    setDetailState("loading");
    setDetailError("");

    listGuardianPortalResidents()
      .then((response) => {
        if (cancelled) return;
        setResidents(response.residents);
        if (response.residents.length > 0) {
          setSelectedResidentId(response.residents[0].residentId);
          setDetailState("idle");
        } else {
          setDetailState("ready");
        }
      })
      .catch(() => {
        if (cancelled) return;
        setDetailState("error");
        setDetailError(UI_TEXT.errResidents);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (selectedResidentId === null) return;
    if (detailsByResidentId[selectedResidentId]) return;

    let cancelled = false;
    setDetailState("loading");
    setDetailError("");

    listGuardianPortalDetails(selectedResidentId)
      .then((response) => {
        if (cancelled) return;
        setDetailsByResidentId((current) => ({
          ...current,
          [selectedResidentId]: response.details,
        }));
        setDetailState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setDetailState("error");
        setDetailError(UI_TEXT.errDetails);
      });

    return () => {
      cancelled = true;
    };
  }, [detailsByResidentId, selectedResidentId]);

  const selectedResident = useMemo(
    () =>
      residents.find((resident) => resident.residentId === selectedResidentId) ??
      null,
    [residents, selectedResidentId],
  );

  const selectedDetails =
    selectedResidentId === null ? [] : detailsByResidentId[selectedResidentId] ?? [];

  return (
    <div className="min-h-[var(--app-vh)] bg-[#F7F7F8] text-[#111827]">
      <header className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-[#F7F7F8]/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-[520px] items-center px-4">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] text-[#6B7280]">{UI_TEXT.titleTop}</p>
            <p className="truncate text-[16px] text-[#111827]" style={{ fontWeight: 800 }}>
              {UI_TEXT.titleMain}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[520px] px-4 pb-10 pt-4">
        <section className="rounded-[8px] border border-[#E5E7EB] bg-white p-4">
          <p className="text-[12px] text-[#6B7280]">{UI_TEXT.residentSelect}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {residents.map((resident) => {
              const selected = resident.residentId === selectedResidentId;
              return (
                <button
                  key={resident.residentId}
                  type="button"
                  onClick={() => setSelectedResidentId(resident.residentId)}
                  className={`inline-flex h-10 items-center rounded-full border px-4 text-[14px] transition ${
                    selected
                      ? "border-[#111827] bg-[#111827] text-white"
                      : "border-[#E5E7EB] bg-white text-[#374151]"
                  }`}
                  style={{ fontWeight: 700 }}
                >
                  {resident.residentName}
                  {resident.room ? ` · ${resident.room}` : ""}
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-4 rounded-[8px] border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] text-[#111827]" style={{ fontWeight: 800 }}>
              {UI_TEXT.detailList}
            </h2>
            {selectedResident ? (
              <span className="text-[12px] text-[#6B7280]">
                {selectedResident.residentName}
                {selectedResident.room ? ` · ${selectedResident.room}` : ""}
              </span>
            ) : null}
          </div>

          {detailState === "loading" ? (
            <p className="mt-4 text-[14px] text-[#6B7280]">{UI_TEXT.loading}</p>
          ) : null}

          {detailState === "error" ? (
            <p className="mt-4 text-[14px] text-[#B91C1C]">{detailError}</p>
          ) : null}

          {detailState !== "loading" &&
          detailState !== "error" &&
          residents.length === 0 ? (
            <p className="mt-4 text-[14px] text-[#6B7280]">{UI_TEXT.emptyResidents}</p>
          ) : null}

          {detailState !== "loading" &&
          detailState !== "error" &&
          residents.length > 0 &&
          selectedDetails.length === 0 ? (
            <p className="mt-4 text-[14px] text-[#6B7280]">{UI_TEXT.emptyDetails}</p>
          ) : null}

          {selectedResident && selectedDetails.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {selectedDetails.map((detail) => (
                <li key={detail.detailId}>
                  <a
                    href={buildDetailHref(
                      detail.residentId,
                      detail.detailId,
                      selectedResident.facilityId,
                    )}
                    className="flex items-center justify-between rounded-[8px] border border-[#E5E7EB] bg-[#FAFAFA] px-4 py-3 transition hover:border-[#D1D5DB] hover:bg-white"
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] text-[#111827]" style={{ fontWeight: 760 }}>
                        {formatRecordDate(detail.recordDate)}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#6B7280]">
                        {UI_TEXT.recordIdPrefix} {detail.detailId}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#9CA3AF]" />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <section className="mt-4 rounded-[8px] bg-[#111827] p-5 text-white">
          <div className="flex gap-3">
            <Home className="mt-0.5 h-5 w-5 shrink-0 text-[#D1D5DB]" />
            <p className="text-[13px] leading-relaxed text-[#D1D5DB]">
              {UI_TEXT.footer}
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
