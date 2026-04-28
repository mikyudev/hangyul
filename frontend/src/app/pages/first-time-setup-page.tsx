import { useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { BrandMark } from "../components/admin-login/brand-mark";
import { SetupActionBar } from "../components/admin-setup/setup-action-bar";
import { SetupStepper } from "../components/admin-setup/setup-ui";
import { SetupUploadPage } from "../components/admin-setup/setup-upload-page";
import type { SetupKind } from "../components/admin-setup/types";
import { markGuardianSetupComplete, markResidentSetupComplete } from "../lib/setup-state";

export function FirstTimeSetupPage() {
  const pathname = window.location.pathname;
  const currentStep: SetupKind = pathname.includes("/guardians") ? "guardians" : "residents";
  const [uploaded, setUploaded] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [savedMessage, setSavedMessage] = useState<string>();

  const isResidentStep = currentStep === "residents";
  const stepNumber = isResidentStep ? 1 : 2;

  const pageCopy = useMemo(
    () =>
      isResidentStep
        ? {
            title: "처음 이용 전, 입소자 정보를 등록해 주세요.",
            desc: "입소자 등록과 보호자 등록을 완료하면 한결 관리자 페이지를 바로 이용할 수 있습니다.",
          }
        : {
            title: "이제 보호자 정보를 등록해 주세요.",
            desc: "보호자 연락처를 입소자와 연결하면 알림톡 발송 준비가 완료됩니다.",
          },
    [isResidentStep]
  );

  const handlePrevious = () => {
    if (isResidentStep) {
      window.location.href = "/admin/login";
      return;
    }
    window.location.href = "/admin/setup/residents";
  };

  const handleSave = () => {
    setSavedMessage(`${isResidentStep ? "입소자" : "보호자"} 등록 진행 상황을 임시 저장했습니다.`);
  };

  const handleReupload = () => {
    setUploaded(false);
    setSavedMessage(undefined);
    setResetKey((value) => value + 1);
  };

  const handleNext = () => {
    if (!uploaded) return;

    if (isResidentStep) {
      markResidentSetupComplete();
      window.location.href = "/admin/setup/guardians";
      return;
    }

    markGuardianSetupComplete();
    window.location.href = "/admin/dashboard";
  };

  return (
    <div className="min-h-screen bg-[#F4F8FC] text-[#14233A]">
      <header className="border-b border-[#DCE6F2] bg-white">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <BrandMark />
          <a
            href="/admin/login"
            className="inline-flex items-center gap-2 rounded-full border border-[#D8E3EF] bg-white px-4 py-2 text-[14px] text-[#4E6074] transition hover:border-[#BBD2EA] hover:text-[#2467B2]"
          >
            <ArrowLeft className="h-4 w-4" />
            로그인으로 돌아가기
          </a>
        </div>
      </header>

      <main className="admin-login-enter relative overflow-hidden pb-28">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[linear-gradient(180deg,#DDEEFF_0%,rgba(244,248,252,0)_100%)]" />
        <div className="pointer-events-none absolute left-[6%] top-32 h-72 w-72 rounded-full bg-[#BBDCFB]/40 blur-3xl" />
        <div className="pointer-events-none absolute right-[8%] top-52 h-80 w-80 rounded-full bg-[#DDE9D8]/60 blur-3xl" />

        <div className="relative mx-auto max-w-[1240px] space-y-6 px-5 py-8 sm:px-8 lg:py-10">
          <section className="rounded-[34px] border border-[#DCE6F2] bg-white/90 p-6 shadow-[0_24px_80px_-58px_rgba(28,64,108,0.42)] lg:p-8">
            <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_460px] lg:items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF6FF] px-3 py-1.5 text-[14px] text-[#256FC1]">
                  <CheckCircle2 className="h-4 w-4" />
                  최초 로그인 필수 설정
                </div>
                <h1 className="mt-5 text-[36px] tracking-[-0.055em] text-[#14233A] sm:text-[48px]" style={{ fontWeight: 820 }}>
                  {pageCopy.title}
                </h1>
                <p className="mt-4 max-w-2xl text-[18px] leading-relaxed text-[#5D6B7B]">{pageCopy.desc}</p>
              </div>
              <SetupStepper step={stepNumber as 1 | 2} />
            </div>
          </section>

          {savedMessage && (
            <div className="rounded-[22px] border border-[#CFE8D8] bg-[#F3FAF5] px-5 py-4 text-[15px] text-[#4E8061]">
              {savedMessage}
            </div>
          )}

          <SetupUploadPage
            key={`${currentStep}-${resetKey}`}
            kind={currentStep}
            onUploadedChange={setUploaded}
          />
        </div>
      </main>

      <SetupActionBar
        isFirstStep={isResidentStep}
        isFinalStep={!isResidentStep}
        canContinue={uploaded}
        onPrevious={handlePrevious}
        onSave={handleSave}
        onReupload={handleReupload}
        onNext={handleNext}
      />
    </div>
  );
}
