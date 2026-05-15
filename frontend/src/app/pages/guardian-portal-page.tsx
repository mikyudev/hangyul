import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Home,
  UserRound,
} from "lucide-react";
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
  loading:
    "\uAE30\uB85D\uC744 \uBD88\uB7EC\uC624\uB294 \uC911\uC785\uB2C8\uB2E4.",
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
  const [selectedResidentId, setSelectedResidentId] = useState<number | null>(
    null,
  );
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
      residents.find(
        (resident) => resident.residentId === selectedResidentId,
      ) ?? null,
    [residents, selectedResidentId],
  );

  const selectedDetails =
    selectedResidentId === null
      ? []
      : (detailsByResidentId[selectedResidentId] ?? []);

  return (
    <div className="min-h-[var(--app-vh)] bg-[#F3F6F8] text-[#172033]">
      <header className="sticky top-0 z-20 border-b border-[#D8DEE8] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[76px] w-full max-w-[640px] items-center px-4">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] text-[#687386]">
              {UI_TEXT.titleTop}
            </p>
            <p
              className="truncate text-[20px] text-[#172033]"
              style={{ fontWeight: 860 }}
            >
              {UI_TEXT.titleMain}
            </p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-[8px] bg-[#EEF6F1] text-[#3F7251]">
            <Home className="h-5 w-5" />
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[640px] px-4 pb-12 pt-5">
        <section className="rounded-[8px] border border-[#D8DEE8] bg-[#263247] p-5 text-white shadow-[0_24px_58px_-44px_rgba(17,24,39,0.42)]">
          <p className="text-[14px] text-[#D7DEE8]">보호자 전용 화면</p>
          <h1
            className="mt-2 break-keep text-[30px] leading-tight text-white"
            style={{ fontWeight: 880 }}
          >
            어르신의 하루 기록을
            <br />
            한눈에 확인하세요.
          </h1>
          <p className="mt-4 break-keep text-[16px] leading-relaxed text-[#E6EBF1]">
            시설에서 승인해 보낸 기록만 표시됩니다. 날짜를 누르면 자세한 케어
            내용을 볼 수 있습니다.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <div className="rounded-[8px] bg-white/10 p-4">
              <p className="text-[13px] text-[#D7DEE8]">연결 어르신</p>
              <p
                className="mt-1 text-[26px] text-white"
                style={{ fontWeight: 860 }}
              >
                {residents.length}명
              </p>
            </div>
            <div className="rounded-[8px] bg-white/10 p-4">
              <p className="text-[13px] text-[#D7DEE8]">현재 기록</p>
              <p
                className="mt-1 text-[26px] text-white"
                style={{ fontWeight: 860 }}
              >
                {selectedDetails.length}건
              </p>
            </div>
          </div>
        </section>

        <section className="mt-4 rounded-[8px] border border-[#D8DEE8] bg-white p-4 shadow-[0_18px_44px_-38px_rgba(17,24,39,0.22)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[13px] text-[#687386]">먼저 선택해 주세요</p>
              <h2
                className="mt-1 text-[22px] text-[#172033]"
                style={{ fontWeight: 860 }}
              >
                {UI_TEXT.residentSelect}
              </h2>
            </div>
            <UserRound className="h-6 w-6 text-[#687386]" />
          </div>

          <div className="mt-4 grid gap-2">
            {residents.map((resident) => {
              const selected = resident.residentId === selectedResidentId;
              return (
                <button
                  key={resident.residentId}
                  type="button"
                  onClick={() => setSelectedResidentId(resident.residentId)}
                  className={`flex min-h-[68px] items-center justify-between gap-3 rounded-[8px] border px-4 py-3 text-left transition ${
                    selected
                      ? "border-[#3F7251] bg-[#F3FAF5] text-[#172033]"
                      : "border-[#D8DEE8] bg-white text-[#303A49] hover:border-[#3F7251]"
                  }`}
                >
                  <span className="min-w-0">
                    <span
                      className="block truncate text-[20px]"
                      style={{ fontWeight: 840 }}
                    >
                      {resident.residentName}
                    </span>
                    <span className="mt-0.5 block truncate text-[14px] text-[#687386]">
                      {resident.room ? resident.room : "호실 정보 없음"}
                    </span>
                  </span>
                  {selected ? (
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-[#3F7251]" />
                  ) : (
                    <ChevronRight className="h-5 w-5 shrink-0 text-[#9AA4B2]" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-4 rounded-[8px] border border-[#D8DEE8] bg-white p-4 shadow-[0_18px_44px_-38px_rgba(17,24,39,0.22)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[13px] text-[#687386]">최근 발송된 기록</p>
              <h2
                className="mt-1 text-[22px] text-[#172033]"
                style={{ fontWeight: 860 }}
              >
                {UI_TEXT.detailList}
              </h2>
            </div>
            {selectedResident ? (
              <span
                className="shrink-0 rounded-[8px] bg-[#EEF6F1] px-3 py-1.5 text-[13px] text-[#3F7251]"
                style={{ fontWeight: 760 }}
              >
                {selectedResident.residentName}
              </span>
            ) : null}
          </div>

          {detailState === "loading" ? (
            <p className="mt-4 rounded-[8px] bg-[#F8FAFC] p-4 text-[15px] text-[#687386]">
              {UI_TEXT.loading}
            </p>
          ) : null}

          {detailState === "error" ? (
            <p className="mt-4 rounded-[8px] bg-[#FEF2F2] p-4 text-[15px] text-[#B91C1C]">
              {detailError}
            </p>
          ) : null}

          {detailState !== "loading" &&
          detailState !== "error" &&
          residents.length === 0 ? (
            <p className="mt-4 rounded-[8px] bg-[#F8FAFC] p-4 text-[15px] leading-relaxed text-[#687386]">
              {UI_TEXT.emptyResidents}
            </p>
          ) : null}

          {detailState !== "loading" &&
          detailState !== "error" &&
          residents.length > 0 &&
          selectedDetails.length === 0 ? (
            <p className="mt-4 rounded-[8px] bg-[#F8FAFC] p-4 text-[15px] text-[#687386]">
              {UI_TEXT.emptyDetails}
            </p>
          ) : null}

          {selectedResident && selectedDetails.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {selectedDetails.map((detail) => (
                <li key={detail.detailId}>
                  <a
                    href={buildDetailHref(
                      detail.residentId,
                      detail.detailId,
                      selectedResident.facilityId,
                    )}
                    className="flex min-h-[74px] items-center justify-between rounded-[8px] border border-[#D8DEE8] bg-white px-4 py-3 transition hover:border-[#3F7251] hover:bg-[#F8FAFC]"
                  >
                    <div className="min-w-0">
                      <p
                        className="flex items-center gap-2 text-[20px] text-[#172033]"
                        style={{ fontWeight: 840 }}
                      >
                        <CalendarDays className="h-5 w-5 shrink-0 text-[#687386]" />
                        {formatRecordDate(detail.recordDate)}
                      </p>
                      <p className="mt-1 text-[13px] text-[#687386]">
                        {UI_TEXT.recordIdPrefix} {detail.detailId}
                      </p>
                    </div>
                    <span
                      className="ml-3 inline-flex h-10 shrink-0 items-center gap-1 rounded-[8px] bg-[#263247] px-3 text-[14px] text-white"
                      style={{ fontWeight: 780 }}
                    >
                      보기
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <section className="mt-4 rounded-[8px] bg-[#111827] p-5 text-white">
          <div className="flex gap-3">
            <Home className="mt-0.5 h-5 w-5 shrink-0 text-[#D1D5DB]" />
            <p className="break-keep text-[14px] leading-relaxed text-[#D1D5DB]">
              {UI_TEXT.footer}
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
