import { ArrowLeft, Building2 } from "lucide-react";
import { BrandMark } from "../components/admin-login/brand-mark";
import { HelpPanel } from "../components/admin-login/help-panel";
import { LoginCard } from "../components/admin-login/login-card";
import { ProcessHint } from "../components/admin-login/process-hint";
import { getPostLoginDestination } from "../lib/setup-state";

export function AdminLoginPage() {
  const handleLogin = () => {
    window.location.href = getPostLoginDestination();
  };

  return (
    <div className="min-h-screen bg-[#F6F6F2] text-[#172033]">
      <div className="border-b border-[#D8DEE8] bg-white">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-5">
            <BrandMark />
            <div className="hidden h-8 w-px bg-[#D8DEE8] sm:block" />
            <div className="hidden items-center gap-2 text-[14px] text-[#596371] sm:flex">
              <Building2 className="h-4 w-4 text-[#687383]" />
              관리자 로그인
            </div>
          </div>
          <a
            href="/"
            className="inline-flex items-center gap-2 border border-[#C9D1DC] bg-white px-4 py-2 text-[14px] text-[#4E5866] transition hover:bg-[#F4F6F8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247]"
          >
            <ArrowLeft className="h-4 w-4" />
            서비스 소개로 돌아가기
          </a>
        </div>
      </div>

      <main className="admin-login-enter">
        <div className="mx-auto max-w-[1320px] px-5 py-8 sm:px-8 lg:py-10">
          <div className="mb-5 border border-[#D8DEE8] bg-white px-5 py-4 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.42)]">
            <p className="text-[12px] uppercase text-[#6E7786]">
              Hangyeol Admin Portal
            </p>
            <div className="mt-2 flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
              <div>
                <h1
                  className="text-[28px] text-[#172033] sm:text-[34px]"
                  style={{ fontWeight: 780 }}
                >
                  시설 운영자를 위한 안전한 접속
                </h1>
                <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[#596371]">
                  한결 관리자 페이지는 입소자 기록과 보호자 메시지를 다루는 업무
                  공간입니다. 인증된 계정으로 로그인해 주세요.
                </p>
              </div>
              <div className="border border-[#D8DEE8] bg-[#FAFBFC] px-4 py-2 text-[13px] text-[#596371]">
                평일 09:00-18:00 운영팀 지원
              </div>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(340px,0.7fr)]">
            <div className="space-y-4">
              <LoginCard onLogin={handleLogin} />
              <ProcessHint />
            </div>
            <HelpPanel />
          </div>
        </div>
      </main>

      <footer className="border-t border-[#D8DEE8] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-6 text-[13px] text-[#687383] sm:px-8 md:flex-row md:items-center md:justify-between">
          <span>© 2026 한결. 안전한 돌봄 소통을 위한 관리자 서비스.</span>
          <span>로그인 관련 문의: pyokyungbo@gmail.com</span>
        </div>
      </footer>
    </div>
  );
}
