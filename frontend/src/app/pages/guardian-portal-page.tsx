import { ChevronRight, Home } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  listGuardianPortalDetails,
  listGuardianPortalResidents,
  type GuardianPortalDetailSummary,
  type GuardianPortalResident,
} from "../lib/records-api";

type DetailLoadState = "idle" | "loading" | "ready" | "error";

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
  const [detailError, setDetailError] = useState<string>("");
  const [detailsByResidentId, setDetailsByResidentId] = useState<Record<number, GuardianPortalDetailSummary[]>>({});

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
        setDetailError("?곌껐???대Ⅴ???뺣낫瑜?遺덈윭?ㅼ? 紐삵뻽?듬땲??");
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
        setDetailError("?곸꽭 湲곕줉 紐⑸줉??遺덈윭?ㅼ? 紐삵뻽?듬땲??");
      });

    return () => {
      cancelled = true;
    };
  }, [detailsByResidentId, selectedResidentId]);

  const selectedResident = useMemo(
    () => residents.find((resident) => resident.residentId === selectedResidentId) ?? null,
    [residents, selectedResidentId],
  );
  const selectedDetails =
    selectedResidentId === null ? [] : detailsByResidentId[selectedResidentId] ?? [];

  return (
    <div className="min-h-[var(--app-vh)] bg-[#F7F7F8] text-[#111827]">
      <header className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-[#F7F7F8]/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-[520px] items-center px-4">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] text-[#6B7280]">한결 보호자</p>
            <p className="truncate text-[16px] text-[#111827]" style={{ fontWeight: 800 }}>
              내 어르신 기록
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[520px] px-4 pb-10 pt-4">
        <section className="rounded-[8px] border border-[#E5E7EB] bg-white p-4">
          <p className="text-[12px] text-[#6B7280]">?대Ⅴ???좏깮</p>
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
                  {resident.room ? ` 쨌 ${resident.room}` : ""}
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-4 rounded-[8px] border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] text-[#111827]" style={{ fontWeight: 800 }}>
              ?곸꽭 湲곕줉
            </h2>
            {selectedResident ? (
              <span className="text-[12px] text-[#6B7280]">
                {selectedResident.residentName}
                {selectedResident.room ? ` 쨌 ${selectedResident.room}` : ""}
              </span>
            ) : null}
          </div>

          {detailState === "loading" ? (
            <p className="mt-4 text-[14px] text-[#6B7280]">湲곕줉??遺덈윭?ㅻ뒗 以묒엯?덈떎.</p>
          ) : null}

          {detailState === "error" ? (
            <p className="mt-4 text-[14px] text-[#B91C1C]">{detailError}</p>
          ) : null}

          {detailState !== "loading" && detailState !== "error" && residents.length === 0 ? (
            <p className="mt-4 text-[14px] text-[#6B7280]">
              ?꾩옱 ?곌껐???대Ⅴ?좎씠 ?놁뒿?덈떎. ?쒖꽕 愿由ъ옄?먭쾶 臾몄쓽??二쇱꽭??
            </p>
          ) : null}

          {detailState !== "loading" && detailState !== "error" && residents.length > 0 && selectedDetails.length === 0 ? (
            <p className="mt-4 text-[14px] text-[#6B7280]">?쒖떆???곸꽭 湲곕줉???놁뒿?덈떎.</p>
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
                        湲곕줉 ID {detail.detailId}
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
              ?쒖꽕?먯꽌 諛쒖넚???뱀씤 湲곕줉留??쒖떆?⑸땲?? 議고쉶 沅뚰븳? 蹂댄샇??蹂몄씤 怨꾩젙???곌껐??              ?대Ⅴ?좎쑝濡??쒗븳?⑸땲??
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
