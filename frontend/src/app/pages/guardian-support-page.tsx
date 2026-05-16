import {
  ChevronLeft,
  Clock,
  FileText,
  Phone,
} from "lucide-react";
import { useEffect, useState } from "react";
import { GuardianBottomNav } from "../components/guardian-bottom-nav";
import { GuardianHeader } from "../components/guardian-header";
import { GuardianResidentTabs } from "../components/guardian-resident-tabs";
import { useGuardianResidentDetails } from "../hooks/use-guardian-resident-details";
import {
  getGuardianPortalDetail,
  type GuardianPortalDetail,
} from "../lib/records-api";

type LoadState = "idle" | "loading" | "ready" | "error";

function formatPhoneNumber(phone: string | null | undefined) {
  const value = phone?.trim();
  return value || "전화번호 준비 중";
}

function toTelHref(phone: string | null | undefined) {
  const digits = phone?.replace(/[^\d+]/g, "") ?? "";
  return digits ? `tel:${digits}` : "";
}

export function GuardianSupportPage() {
  const [contactState, setContactState] = useState<LoadState>("idle");
  const [contactErrorMessage, setContactErrorMessage] = useState("");
  const [latestDetail, setLatestDetail] = useState<GuardianPortalDetail | null>(null);
  const {
    guardianName,
    residents,
    selectedResident,
    selectedResidentId,
    selectedDetails,
    loadState: residentDetailState,
    errorMessage: residentErrorMessage,
    setSelectedResidentId,
  } = useGuardianResidentDetails({
    detailErrorMessage: "문의에 필요한 기록 목록을 불러오지 못했습니다.",
  });

  useEffect(() => {
    if (!selectedResident) {
      setLatestDetail(null);
      setContactState(residentDetailState === "ready" ? "ready" : "idle");
      return;
    }

    if (residentDetailState !== "ready") {
      setLatestDetail(null);
      setContactState("idle");
      return;
    }

    const latest = selectedDetails[0] ?? null;
    if (!latest) {
      setLatestDetail(null);
      setContactState("ready");
      return;
    }

    let cancelled = false;
    setContactState("loading");
    setContactErrorMessage("");
    setLatestDetail(null);

    getGuardianPortalDetail(selectedResident.residentId, latest.detailId, selectedResident.facilityId)
      .then((detail) => {
        if (cancelled) return;
        setLatestDetail(detail);
        setContactState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setContactState("error");
        setContactErrorMessage("시설 연락처를 불러오지 못했습니다.");
      });

    return () => {
      cancelled = true;
    };
  }, [residentDetailState, selectedDetails, selectedResident]);

  const phoneNumber = latestDetail?.facilityContactPhone ?? null;
  const telHref = toTelHref(phoneNumber);
  const facilityName = latestDetail?.facilityName?.trim() || "시설";
  const isLoading = residentDetailState === "loading" || contactState === "loading";
  const errorMessage = residentErrorMessage || contactErrorMessage;

  return (
    <div className="min-h-[var(--app-vh)] bg-white text-[#101A2E]">
      <GuardianHeader guardianName={guardianName} />

      <main className="mx-auto w-full max-w-[1180px] px-5 py-6 pb-24 md:pb-12">
        <a href="/guardian/portal" className="mb-5 inline-flex items-center gap-2 text-[14px] text-[#526072]" style={{ fontWeight: 760 }}>
          <ChevronLeft className="h-4 w-4" />
          홈으로
        </a>

        <section className="border-b border-[#D8E1EC] pb-5">
          <h1 className="break-keep text-[34px] leading-tight text-[#07162E] md:text-[46px]" style={{ fontWeight: 940 }}>
            전화 문의
          </h1>
          <p className="mt-3 max-w-[720px] break-keep text-[16px] leading-relaxed text-[#526072]">
            궁금한 점은 시설로 문의할 수 있어요.
          </p>
        </section>

        <GuardianResidentTabs residents={residents} selectedResidentId={selectedResidentId} onSelect={setSelectedResidentId} />

        {residentDetailState === "error" || contactState === "error" ? (
          <p className="mb-5 rounded-[10px] border border-[#F5C7C7] bg-[#FFF5F5] p-5 text-[15px] text-[#C03434]">
            {errorMessage}
          </p>
        ) : null}

        <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="rounded-[12px] border border-[#C6D1DE] bg-[#F8FAFC] p-6 md:p-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-center">
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[14px] bg-[#E1F1E8] text-[#23734F]">
                <Phone className="h-10 w-10" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] text-[#526072]" style={{ fontWeight: 780 }}>
                  {isLoading ? "시설 연락처 확인 중" : facilityName}
                </p>
                <h2 className="mt-2 break-all text-[36px] leading-tight text-[#07162E] md:text-[46px]" style={{ fontWeight: 940 }}>
                  {isLoading ? "잠시만 기다려 주세요" : formatPhoneNumber(phoneNumber)}
                </h2>
                <p className="mt-3 break-keep text-[15px] leading-relaxed text-[#526072]">
                  통화 연결 전 선택하신 어르신과 시설명을 한 번 더 확인해 주세요.
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              {telHref ? (
                <a href={telHref} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[8px] bg-[#071D36] px-6 text-[17px] text-white md:hidden" style={{ fontWeight: 880 }}>
                  <Phone className="h-5 w-5" />
                  전화 걸기
                </a>
              ) : (
                <button type="button" disabled className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[8px] bg-[#AAB4C2] px-6 text-[17px] text-white md:hidden" style={{ fontWeight: 880 }}>
                  <Phone className="h-5 w-5" />
                  전화번호 준비 중
                </button>
              )}
              <a href="/guardian/portal/records" className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[8px] border border-[#C6D1DE] bg-white px-6 text-[16px] text-[#13233C]" style={{ fontWeight: 820 }}>
                <FileText className="h-5 w-5" />
                기록 먼저 보기
              </a>
            </div>
          </div>

          <aside>
            <section className="flex h-full min-h-[260px] flex-col justify-center rounded-[12px] border border-[#C6D1DE] bg-white p-7">
              <Clock className="h-8 w-8 text-[#23734F]" />
              <h2 className="mt-4 text-[24px] text-[#13233C]" style={{ fontWeight: 900 }}>
                문의 전 확인해 주세요
              </h2>
              <p className="mt-3 break-keep text-[16px] leading-relaxed text-[#66758A]">
                통화 전에 최근 기록을 먼저 보면 시설과 더 빠르게 이야기할 수 있어요. 운영 상황에 따라 연결이 늦어질 수 있습니다.
              </p>
              <div className="mt-5 rounded-[10px] border border-[#E1E7EF] bg-[#F8FAFC] p-4 text-[14px] leading-relaxed text-[#526072]">
                급한 내용은 바로 전화로 문의해 주세요. 단순 확인 사항은 기록 먼저 보기를 권장드려요.
              </div>
            </section>
          </aside>
        </section>
      </main>

      <GuardianBottomNav />
    </div>
  );
}
