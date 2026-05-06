import { useState } from "react";
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Loader2, X } from "lucide-react";
import { UploadDropzone } from "./upload-dropzone";
import { SetupCard } from "./setup-ui";
import type { SetupKind } from "./types";
import {
  guardiansUploadDecision,
  residentsUploadDecision,
  uploadGuardians,
  uploadResidents,
  type GuardianBaseUploadResult,
  type ResidentBaseUploadResult,
} from "../../lib/records-api";
import { ApiError } from "../../lib/api-client";

// 백엔드 파서 기준: 어르신 기본정보는 6번째 행부터 컬럼 인덱스 1/3/7/8/9를 읽음
//   B열: 어르신명(필수), D열: 생년월일, H열: 호실, I열: 입소일(필수), J열: 퇴소일
const residentTemplate =
  ",어르신명,,생년월일,,,,호실,입소일,퇴소일\n,김옥자,,1941.03.12,,,,305호,2024.11.08,";

// 백엔드 파서 기준: 보호자 기본정보는 7번째 행부터 컬럼 인덱스 1, 3, 6/7/8, 9/10/11, 12/13/14
//   B열: 수급자명(필수), D열: 수급자 생년월일, G/J/M열: 보호자 성명(슬롯1/2/3)
//   H/K/N열: 관계, I/L/O열: 휴대폰
const guardianTemplate =
  ",수급자명,,수급자 생년월일,,,보호자1 성명,관계,휴대폰,보호자2 성명,관계,휴대폰,보호자3 성명,관계,휴대폰\n,김옥자,,1941.03.12,,,김영희,딸,010-2384-7291,,,,,,";

type SetupUploadPageProps = {
  kind: SetupKind;
  onUploadedChange: (uploaded: boolean) => void;
};

type Stage = "idle" | "uploading" | "duplicate" | "done" | "error";

type UploadResult = ResidentBaseUploadResult | GuardianBaseUploadResult;

function isResidentResult(
  kind: SetupKind,
  _result: UploadResult,
): _result is ResidentBaseUploadResult {
  return kind === "residents";
}

export function SetupUploadPage({ kind, onUploadedChange }: SetupUploadPageProps) {
  const [fileName, setFileName] = useState<string>();
  const [stage, setStage] = useState<Stage>("idle");
  const [result, setResult] = useState<UploadResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>();

  const isResident = kind === "residents";
  const title = isResident ? "입소자 등록" : "보호자 등록";

  const handleResult = (next: UploadResult) => {
    setResult(next);
    if (next.requiresDecision && next.pendingUploadId != null) {
      setStage("duplicate");
      onUploadedChange(false);
    } else if (next.processed) {
      setStage("done");
      onUploadedChange(true);
    } else {
      // 처리되지 않았고 결정 대기도 아니면 (서버가 중단 처리) 에러 화면
      setErrorMessage("업로드 처리가 중단되었습니다. 파일을 확인하고 다시 시도해 주세요.");
      setStage("error");
      onUploadedChange(false);
    }
  };

  const handleError = (err: unknown) => {
    const msg =
      err instanceof ApiError
        ? err.message
        : err instanceof Error
          ? err.message
          : "업로드 중 오류가 발생했습니다.";
    setErrorMessage(msg);
    setStage("error");
    onUploadedChange(false);
  };

  const handleUpload = async (file: File) => {
    setFileName(file.name);
    setStage("uploading");
    setErrorMessage(undefined);
    onUploadedChange(false);
    try {
      const res = isResident ? await uploadResidents(file) : await uploadGuardians(file);
      handleResult(res);
    } catch (err) {
      handleError(err);
    }
  };

  const handleDecision = async (decision: "ACCEPT" | "REJECT") => {
    if (!result?.pendingUploadId) return;
    setStage("uploading");
    try {
      const next = isResident
        ? await residentsUploadDecision(result.pendingUploadId, decision)
        : await guardiansUploadDecision(result.pendingUploadId, decision);
      handleResult(next);
    } catch (err) {
      handleError(err);
    }
  };

  const handleRetry = () => {
    setStage("idle");
    setResult(null);
    setErrorMessage(undefined);
    setFileName(undefined);
    onUploadedChange(false);
  };

  return (
    <div className="space-y-5">
      <SetupCard className="p-4 lg:p-5">
        <UploadDropzone
          title={`${title} 엑셀 파일 업로드`}
          description={
            isResident
              ? "장기요양급여 어르신 기본정보 양식(.xlsx)을 업로드해 주세요. B열 어르신명·I열 입소일이 필수입니다."
              : "장기요양급여 보호자 기본정보 양식(.xlsx)을 업로드해 주세요. B열 수급자명·G/J/M열 보호자 성명·I/L/O열 휴대폰이 필수입니다."
          }
          templateName={isResident ? "hangyeol-resident-template.csv" : "hangyeol-guardian-template.csv"}
          templateCsv={isResident ? residentTemplate : guardianTemplate}
          fileName={fileName}
          onUpload={(file) => { void handleUpload(file); }}
        />
      </SetupCard>

      {stage === "uploading" ? (
        <SetupCard className="p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#EEF1F5] text-[#263247]">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
          <h2 className="mt-4 text-[18px] text-[#172033]" style={{ fontWeight: 760 }}>
            업로드 중입니다
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#687383]">
            파일을 처리하고 있어요. 잠시만 기다려 주세요.
          </p>
        </SetupCard>
      ) : null}

      {stage === "error" ? (
        <SetupCard className="p-5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FCEEEE] text-[#B23A3A]">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[16px] text-[#172033]" style={{ fontWeight: 760 }}>
                업로드를 완료하지 못했습니다
              </h2>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[#687383]">{errorMessage}</p>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-3 inline-flex h-9 items-center gap-1.5 border border-[#C9D1DC] bg-white px-3 text-[13px] text-[#263247] transition hover:bg-[#F4F6F8]"
                style={{ fontWeight: 720 }}
              >
                다시 업로드
              </button>
            </div>
          </div>
        </SetupCard>
      ) : null}

      {stage === "done" && result ? (
        <SetupCard className="p-5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E9F1EC] text-[#2F6B48]">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[16px] text-[#172033]" style={{ fontWeight: 760 }}>
                {title} 업로드가 완료되었습니다
              </h2>
              <p className="mt-1 text-[13px] text-[#687383]">
                대상 기간: <span className="text-[#172033]" style={{ fontWeight: 720 }}>{result.targetPeriod || "-"}</span>
              </p>
              {isResidentResult(kind, result) ? (
                <div className="mt-3 grid gap-2 sm:grid-cols-4">
                  <SummaryStat label="총 행" value={result.totalRows} />
                  <SummaryStat label="신규 등록" value={result.createdResidentCount} accent />
                  <SummaryStat label="기존" value={result.existingResidentCount} />
                  <SummaryStat label="건너뜀" value={result.skippedRowCount} muted />
                </div>
              ) : (
                <div className="mt-3 grid gap-2 sm:grid-cols-4">
                  <SummaryStat label="총 보호자 슬롯" value={result.totalGuardianSlots} />
                  <SummaryStat label="신규 보호자" value={result.createdGuardianCount} accent />
                  <SummaryStat label="기존" value={result.existingGuardianCount} />
                  <SummaryStat label="건너뜀" value={result.skippedGuardianSlotCount} muted />
                  <SummaryStat label="시설 연결" value={result.linkedFacilityGuardianCount} />
                  <SummaryStat label="입소자 연결" value={result.linkedResidentGuardianCount} />
                  <SummaryStat label="미매칭 입소자" value={result.unmatchedResidentCount} muted />
                </div>
              )}
            </div>
          </div>
        </SetupCard>
      ) : null}

      {stage === "idle" ? (
        <SetupCard className="p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#F4F6F8] text-[#8A98A8]">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-[22px] text-[#172033]" style={{ fontWeight: 760 }}>
            업로드 후 결과가 표시됩니다.
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-[14px] leading-relaxed text-[#687383]">
            파일을 업로드하면 신규/기존/건너뜀 등 등록 결과를 확인할 수 있습니다.
          </p>
        </SetupCard>
      ) : null}

      {stage === "duplicate" && result ? (
        <DuplicateDecisionModal
          kind={kind}
          targetPeriod={result.targetPeriod}
          onAccept={() => { void handleDecision("ACCEPT"); }}
          onReject={() => { void handleDecision("REJECT"); }}
        />
      ) : null}
    </div>
  );
}

function SummaryStat({
  label,
  value,
  accent,
  muted,
}: {
  label: string;
  value: number;
  accent?: boolean;
  muted?: boolean;
}) {
  const valueColor = accent ? "text-[#2F6B48]" : muted ? "text-[#8A98A8]" : "text-[#172033]";
  return (
    <div className="border border-[#D8DEE8] bg-white px-3 py-2.5">
      <p className="text-[11px] text-[#687383]" style={{ fontWeight: 720 }}>
        {label}
      </p>
      <p className={`mt-0.5 text-[18px] tabular-nums ${valueColor}`} style={{ fontWeight: 800 }}>
        {value}
      </p>
    </div>
  );
}

function DuplicateDecisionModal({
  kind,
  targetPeriod,
  onAccept,
  onReject,
}: {
  kind: SetupKind;
  targetPeriod: string;
  onAccept: () => void;
  onReject: () => void;
}) {
  const [acknowledged, setAcknowledged] = useState(false);
  const isResident = kind === "residents";
  const subjectLabel = isResident ? "입소자" : "보호자";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(20,35,58,0.42)] px-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-[560px] border-2 border-[#DC2626] bg-white shadow-[0_36px_80px_-32px_rgba(20,35,58,0.55)]">
        <header className="flex items-center justify-between bg-[#DC2626] px-5 py-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-white" />
            <h2 className="text-[16px] text-white" style={{ fontWeight: 800 }}>
              {subjectLabel} 명단 전체 동기화 — 신중히 진행해 주세요
            </h2>
          </div>
          <button
            type="button"
            onClick={onReject}
            aria-label="닫기"
            className="flex h-8 w-8 items-center justify-center text-white hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="px-5 py-5 space-y-3 text-[13.5px] leading-relaxed text-[#4E5866]">
          <p>
            대상 기간 <span className="text-[#172033]" style={{ fontWeight: 760 }}>{targetPeriod || "-"}</span>에 이미 업로드된 데이터가 있습니다.
          </p>
          <p>
            <span className="text-[#172033]" style={{ fontWeight: 760 }}>이 업로드는 단순 추가가 아닌 "전체 명단 교체"입니다.</span>{" "}
            업로드한 엑셀에 들어있는 {subjectLabel}만 남고, 새 파일에 없는 기존 {subjectLabel}는 삭제됩니다.
          </p>
          {isResident ? (
            <div className="border border-[#F5C6CB] bg-[#FEF2F2] px-3 py-2.5 text-[12.5px] text-[#B91C1C]">
              <p style={{ fontWeight: 720 }}>입소자가 삭제되면 함께 삭제되는 항목</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                <li>해당 입소자의 모든 돌봄기록 원본·정제본</li>
                <li>해당 입소자에 대해 발송 대기 중이거나 발송 완료된 알림톡 이력</li>
                <li>해당 입소자에 연결된 보호자 매핑</li>
              </ul>
            </div>
          ) : (
            <div className="border border-[#F5C6CB] bg-[#FEF2F2] px-3 py-2.5 text-[12.5px] text-[#B91C1C]">
              <p style={{ fontWeight: 720 }}>보호자 매핑이 삭제되면</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                <li>해당 보호자-입소자 연결이 끊어져 알림톡이 더 이상 발송되지 않습니다</li>
                <li>그 시설에서 더 이상 연결되지 않는 보호자는 시설 매핑에서 분리됩니다</li>
              </ul>
            </div>
          )}
          <p className="text-[12.5px] text-[#7A8898]">
            한 명을 추가하려고 한 명짜리 엑셀을 올리면 기존 모든 {subjectLabel}가 삭제됩니다. 항상 <span style={{ fontWeight: 720 }}>전체 최신 명단</span>이 들어 있는 파일을 올려 주세요.
          </p>

          <label className="mt-2 flex items-start gap-2 border border-[#D8DEE8] bg-[#FAFBFC] px-3 py-2.5 text-[12.5px] text-[#172033]">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
              className="mt-0.5 h-4 w-4 cursor-pointer accent-[#DC2626]"
            />
            <span>
              위 내용을 확인했고, 이 파일이 <span style={{ fontWeight: 720 }}>전체 명단</span>이라는 것을 알고 있습니다.
            </span>
          </label>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[#D8DEE8] bg-[#FAFBFC] px-5 py-4">
          <button
            type="button"
            onClick={onReject}
            className="h-10 border border-[#C9D1DC] bg-white px-4 text-[13px] text-[#4E5866] transition hover:bg-[#F4F6F8]"
            style={{ fontWeight: 760 }}
          >
            취소
          </button>
          <button
            type="button"
            onClick={onAccept}
            disabled={!acknowledged}
            className="inline-flex h-10 items-center gap-1.5 bg-[#DC2626] px-5 text-[13px] text-white transition hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:bg-[#E5A5A5]"
            style={{ fontWeight: 800 }}
          >
            전체 명단 교체 진행
          </button>
        </footer>
      </div>
    </div>
  );
}
