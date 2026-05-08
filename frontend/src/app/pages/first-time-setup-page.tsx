import { useState } from "react";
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
  const pageCopy = isResidentStep
    ? {
        title: "처음 이용 전, 입소자 정보를 등록해 주세요.",
        desc: "입소자 등록과 보호자 등록을 완료하면 한결 관리자 페이지를 바로 이용할 수 있습니다.",
      }
    : {
        title: "이제 보호자 정보를 등록해 주세요.",
        desc: "보호자 연락처를 입소자와 연결하면 알림톡 발송 준비가 완료됩니다.",
      };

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

  // DB 미연결 등 업로드가 실패하는 환경에서 다음 단계로 이동할 수 있도록 임시 우회
  const handleSkip = () => {
    if (isResidentStep) {
      markResidentSetupComplete();
      window.location.href = "/admin/setup/guardians";
      return;
    }
    markGuardianSetupComplete();
    window.location.href = "/admin/dashboard";
  };

  return (
    <div className="min-h-[var(--app-vh)] bg-white text-[#172033]">
      <header className="border-b border-[#D8DEE8] bg-white">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <BrandMark />
          <a
            href="/admin/login"
            className="inline-flex items-center gap-2 border border-[#C9D1DC] bg-white px-4 py-2 text-[14px] text-[#4E5866] transition hover:bg-[#F4F6F8]"
          >
            <ArrowLeft className="h-4 w-4" />
            로그인으로 돌아가기
          </a>
        </div>
      </header>

      <main className="admin-login-enter pb-24">
        <div className="mx-auto max-w-[1320px] space-y-5 px-5 py-6 sm:px-8 lg:py-8">
          <section className="border border-[#D8DEE8] bg-white p-5 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.42)] lg:p-6">
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center">
              <div>
                <div className="inline-flex items-center gap-2 border border-[#D8DEE8] bg-[#FAFBFC] px-3 py-1.5 text-[13px] text-[#263247]">
                  <CheckCircle2 className="h-4 w-4" />
                  최초 로그인 필수 설정
                </div>
                <h1 className="mt-4 text-[28px] text-[#172033] sm:text-[36px]" style={{ fontWeight: 800 }}>
                  {pageCopy.title}
                </h1>
                <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[#596371]">{pageCopy.desc}</p>
              </div>
              <SetupStepper step={stepNumber as 1 | 2} />
            </div>
          </section>

          {savedMessage && (
            <div className="border border-[#CFE8D8] bg-[#F3FAF5] px-4 py-3 text-[14px] text-[#3F7251]">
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
        onSkip={handleSkip}
      />
    </div>
  );
}
