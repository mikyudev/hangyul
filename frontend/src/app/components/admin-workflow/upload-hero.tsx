import {
  useEffect,
  useState,
  type ChangeEvent,
  type DragEvent,
  type RefObject,
} from "react";
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  ListChecks,
  Loader2,
  UploadCloud,
} from "lucide-react";
function UploadProgressMeter({
  label,
  progress,
  tone = "neutral",
}: {
  label: string;
  progress: number;
  tone?: "neutral" | "success" | "warning";
}) {
  const barColor =
    tone === "success" ? "bg-[#3F7B52]" : tone === "warning" ? "bg-[#A06A16]" : "bg-[#263247]";

  return (
    <div className="mx-auto mt-4 w-full max-w-[260px]">
      <div className="mb-1.5 flex items-center justify-between text-[12px] text-[#5F6B7A]">
        <span style={{ fontWeight: 760 }}>{label}</span>
        <span className="text-[#172033]" style={{ fontWeight: 820 }}>
          {progress}%
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[#E5EAF1]">
        <span
          className={`block h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${Math.max(0, Math.min(progress, 100))}%` }}
        />
      </div>
    </div>
  );
}

export function UploadHero({
  isDragging,
  isProgramDragging,
  careRecordChecking,
  careRecordVerified,
  inputRef,
  programInputRef,
  selectedUploadDate,
  selectedCareRecordFileName,
  programFileName,
  programUploading,
  programUploadError,
  programUploadDone,
  canContinue,
  onDrop,
  onDragOver,
  onDragLeave,
  onProgramDrop,
  onProgramDragOver,
  onProgramDragLeave,
  onUploadClick,
  onInputChange,
  onProgramUploadClick,
  onProgramInputChange,
  onSelectedUploadDateChange,
  onContinue,
}: {
  isDragging: boolean;
  isProgramDragging: boolean;
  careRecordChecking: boolean;
  careRecordVerified: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  programInputRef: RefObject<HTMLInputElement | null>;
  selectedUploadDate: string;
  selectedCareRecordFileName?: string;
  programFileName?: string;
  programUploading: boolean;
  programUploadError: string | null;
  programUploadDone: boolean;
  canContinue: boolean;
  onDrop: (event: DragEvent<HTMLDivElement>) => void;
  onDragOver: (event: DragEvent<HTMLDivElement>) => void;
  onDragLeave: () => void;
  onProgramDrop: (event: DragEvent<HTMLDivElement>) => void;
  onProgramDragOver: (event: DragEvent<HTMLDivElement>) => void;
  onProgramDragLeave: () => void;
  onUploadClick: () => void;
  onInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onProgramUploadClick: () => void;
  onProgramInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onSelectedUploadDateChange: (value: string) => void;
  onContinue: () => void;
}) {
  const careRecordSelected = Boolean(selectedCareRecordFileName);
  const careRecordReady = careRecordVerified;
  const programReady = Boolean(programUploadDone);
  const careRecordProgress = careRecordReady ? 100 : careRecordChecking ? 48 : careRecordSelected ? 28 : isDragging ? 18 : 0;
  const [programProgress, setProgramProgress] = useState(0);

  useEffect(() => {
    if (programReady) {
      setProgramProgress(100);
      return undefined;
    }

    if (!programUploading) {
      setProgramProgress(programFileName ? 28 : 0);
      return undefined;
    }

    setProgramProgress(6);
    const timer = window.setInterval(() => {
      setProgramProgress((current) => Math.min(current + 11, 92));
    }, 260);

    return () => window.clearInterval(timer);
  }, [programFileName, programReady, programUploading]);

  return (
    <section className="px-1 py-2">
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.pdf"
        className="sr-only"
        onChange={onInputChange}
      />
      <input
        ref={programInputRef}
        type="file"
        accept=".xlsx,.xls"
        className="sr-only"
        onChange={onProgramInputChange}
      />

      <div className="mb-4 bg-white px-5 py-4 ring-1 ring-[#E1E7EF]">
        <p className="text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
          업로드 기준일
        </p>
        <p className="mt-1 text-[12px] leading-relaxed text-[#5F6B7A]">
          장기요양급여 제공기록지와 프로그램 운영기록에서 이 날짜의 열 또는 시트를 찾아 등록합니다.
        </p>
        <input
          type="date"
          value={selectedUploadDate}
          onChange={(event) => onSelectedUploadDateChange(event.target.value)}
          className="mt-3 h-10 w-full max-w-[280px] border border-[#D5DDE8] bg-white px-3 text-[13px] text-[#172033] outline-none transition focus:border-[#263247] focus:ring-2 focus:ring-[#263247]/20"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={() => {
            if (!careRecordChecking) {
              onUploadClick();
            }
          }}
          role="button"
          tabIndex={careRecordChecking ? -1 : 0}
          aria-disabled={careRecordChecking}
          onKeyDown={(event) => {
            if ((event.key === "Enter" || event.key === " ") && !careRecordChecking) {
              event.preventDefault();
              onUploadClick();
            }
          }}
          className={`group relative flex min-h-[420px] cursor-pointer flex-col justify-between overflow-hidden bg-white p-6 text-left shadow-[0_28px_70px_-48px_rgba(20,35,58,0.55)] ring-1 transition ${
            careRecordReady
              ? "bg-[#FBFEFC] ring-[#2F6B48]"
              : careRecordChecking || isDragging
                ? "ring-[#263247]"
                : "ring-[#E1E7EF] hover:-translate-y-0.5 hover:ring-[#A8B7CA]"
          }`}
        >
          {careRecordReady ? (
            <span
              className="absolute right-5 top-5 inline-flex items-center gap-1.5 bg-[#2F6B48] px-3 py-1.5 text-[12px] text-white shadow-[0_12px_24px_-16px_rgba(47,107,72,0.85)]"
              style={{ fontWeight: 820 }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              준비 완료
            </span>
          ) : null}
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-11 w-11 items-center justify-center bg-[#EEF1F5] text-[#263247]">
                <FileSpreadsheet className="h-5 w-5" />
              </span>
            </div>
            <h3 className="mt-4 text-[19px] leading-tight text-[#172033]" style={{ fontWeight: 800 }}>
              장기요양급여 제공기록지
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#596371]">
              AI가 건강·간호 / 식사·신체활동 영역으로 나눠 보호자용 문구를 정제합니다.
            </p>
          </div>
          <div
            className={`mt-8 border-2 border-dashed px-5 py-7 text-center transition ${
              careRecordReady
                ? "border-solid border-[#2F6B48] bg-[#F0F8F2] shadow-[inset_0_0_0_1px_rgba(47,107,72,0.12),0_18px_40px_-34px_rgba(47,107,72,0.9)]"
                : isDragging
                  ? "border-[#263247] bg-[#F7F9FC]"
                  : "border-[#B8C2D0] bg-[#FAFBFC]"
            }`}
          >
            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl shadow-[0_18px_38px_-28px_rgba(20,35,58,0.7)] transition group-hover:-translate-y-1 ${
                careRecordReady ? "bg-[#2F6B48] text-white" : "bg-[#E9EEF6] text-[#263247]"
              }`}
            >
              {careRecordChecking ? (
                <Loader2 className="h-8 w-8 animate-spin" />
              ) : careRecordReady ? (
                <CheckCircle2 className="h-8 w-8" />
              ) : (
                <UploadCloud className="h-8 w-8" />
              )}
            </div>
            {careRecordChecking ? (
              <p className="mt-4 flex items-center justify-center gap-1.5 text-[13px] text-[#263247]" style={{ fontWeight: 760 }}>
                돌봄기록 중복 확인 중
              </p>
            ) : selectedCareRecordFileName ? (
              <div
                className="mx-auto mt-4 flex max-w-[340px] items-center justify-center gap-2 bg-white px-3 py-2 text-[13px] text-[#2F6B48] shadow-[0_14px_34px_-28px_rgba(47,107,72,0.95)] ring-1 ring-[#C8E0CD]"
                style={{ fontWeight: 820 }}
                aria-live="polite"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="truncate">{selectedCareRecordFileName}</span>
              </div>
            ) : (
              <p className="mt-4 text-[13px] text-[#172033]" style={{ fontWeight: 800 }}>
                파일을 끌어오거나 선택해 주세요
              </p>
            )}
            <p className="mt-1 text-[12px] text-[#7A8898]">.xlsx / .xls / .pdf</p>
            <UploadProgressMeter
              label={careRecordReady ? "확인 완료" : careRecordChecking ? "중복 확인 중" : "대기 중"}
              progress={careRecordProgress}
              tone={careRecordReady ? "success" : "neutral"}
            />
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                if (!careRecordChecking) {
                  onUploadClick();
                }
              }}
              disabled={careRecordChecking}
              className="mt-3 inline-flex h-10 items-center justify-center gap-2 bg-[#263247] px-4 text-[13px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:opacity-50"
              style={{ fontWeight: 760 }}
            >
              <UploadCloud className="h-4 w-4" />
              {selectedCareRecordFileName ? "파일 변경" : "파일 선택"}
            </button>
          </div>
        </div>

        <div
          onDrop={onProgramDrop}
          onDragOver={onProgramDragOver}
          onDragLeave={onProgramDragLeave}
          onClick={() => {
            if (!programUploading) {
              onProgramUploadClick();
            }
          }}
          role="button"
          tabIndex={programUploading ? -1 : 0}
          aria-disabled={programUploading}
          onKeyDown={(event) => {
            if ((event.key === "Enter" || event.key === " ") && !programUploading) {
              event.preventDefault();
              onProgramUploadClick();
            }
          }}
          className={`group relative flex min-h-[420px] cursor-pointer flex-col justify-between overflow-hidden bg-white p-6 text-left shadow-[0_28px_70px_-48px_rgba(20,35,58,0.55)] ring-1 transition ${
            programReady
              ? "bg-[#FBFEFC] ring-[#2F6B48]"
              : isProgramDragging
                ? "ring-[#263247]"
              : programUploadError
                ? "ring-[#D7A3A3]"
                : "ring-[#E1E7EF] hover:-translate-y-0.5 hover:ring-[#A8B7CA]"
          }`}
        >
          {programReady ? (
            <span
              className="absolute right-5 top-5 inline-flex items-center gap-1.5 bg-[#2F6B48] px-3 py-1.5 text-[12px] text-white shadow-[0_12px_24px_-16px_rgba(47,107,72,0.85)]"
              style={{ fontWeight: 820 }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              업로드 완료
            </span>
          ) : null}
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-11 w-11 items-center justify-center bg-[#EEF1F5] text-[#263247]">
                <ListChecks className="h-5 w-5" />
              </span>
            </div>
            <h3 className="mt-4 text-[19px] leading-tight text-[#172033]" style={{ fontWeight: 800 }}>
              프로그램 등록
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#596371]">
              프로그램 운영기록 엑셀을 먼저 등록해 이후 필터와 사진 첨부 흐름을 바로 사용할 수 있게 합니다.
            </p>
          </div>
          <div
            className={`mt-8 border-2 border-dashed px-5 py-7 text-center transition ${
              programReady
                ? "border-solid border-[#2F6B48] bg-[#F0F8F2] shadow-[inset_0_0_0_1px_rgba(47,107,72,0.12),0_18px_40px_-34px_rgba(47,107,72,0.9)]"
                : isProgramDragging
                  ? "border-[#263247] bg-[#F7F9FC]"
                : programUploadError
                  ? "border-[#D7A3A3] bg-[#FFF8F8]"
                  : "border-[#B8C2D0] bg-[#FAFBFC]"
            }`}
          >
            <div
                  className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl shadow-[0_18px_38px_-28px_rgba(20,35,58,0.7)] transition group-hover:-translate-y-1 ${
                programReady
                  ? "bg-[#2F6B48] text-white"
                  : programUploading
                    ? "bg-[#E8EDF6] text-[#263247]"
                    : "bg-[#E9EEF6] text-[#263247]"
              }`}
            >
              {programUploading ? (
                <Loader2 className="h-8 w-8 animate-spin" />
              ) : programReady ? (
                <CheckCircle2 className="h-8 w-8" />
              ) : isProgramDragging ? (
                <UploadCloud className="h-8 w-8" />
              ) : (
                <ListChecks className="h-8 w-8" />
              )}
            </div>
            {programUploading ? (
              <p className="mt-4 flex items-center justify-center gap-1.5 text-[13px] text-[#263247]" style={{ fontWeight: 760 }}>
                프로그램 파일 업로드 중
              </p>
            ) : programUploadDone ? (
              <div
                className="mx-auto mt-4 flex max-w-[340px] items-center justify-center gap-2 bg-white px-3 py-2 text-[13px] text-[#2F6B48] shadow-[0_14px_34px_-28px_rgba(47,107,72,0.95)] ring-1 ring-[#C8E0CD]"
                style={{ fontWeight: 820 }}
                aria-live="polite"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="truncate">{programFileName ?? "업로드 완료"}</span>
              </div>
            ) : programFileName ? (
              <p className="mt-4 truncate text-[13px] text-[#7A5C00]" style={{ fontWeight: 720 }}>
                {programFileName}
              </p>
            ) : (
              <p className="mt-4 text-[13px] text-[#172033]" style={{ fontWeight: 800 }}>
                엑셀 파일을 선택해 주세요
              </p>
            )}
            <p className="mt-1 text-[12px] text-[#7A8898]">.xlsx / .xls</p>
            <UploadProgressMeter
              label={programReady ? "업로드 완료" : programUploading ? "업로드 중" : "대기 중"}
              progress={programProgress}
              tone={programReady ? "success" : programUploadError ? "warning" : "neutral"}
            />
            {programUploadError ? (
              <p className="mt-2 text-[12px] leading-relaxed text-[#B91C1C]">{programUploadError}</p>
            ) : null}
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                if (!programUploading) {
                  onProgramUploadClick();
                }
              }}
              disabled={programUploading}
              className="mt-3 inline-flex h-10 items-center justify-center gap-2 bg-[#263247] px-4 text-[13px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:opacity-50"
              style={{ fontWeight: 760 }}
            >
              <UploadCloud className="h-4 w-4" />
              {programUploadDone ? "파일 변경" : "파일 선택"}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onContinue}
          disabled={!canContinue}
          className="inline-flex h-11 items-center justify-center gap-2 bg-[#263247] px-5 text-[14px] text-white transition hover:bg-[#172033] disabled:cursor-not-allowed disabled:bg-[#AEB8C8]"
          style={{ fontWeight: 800 }}
        >
          다음
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}

