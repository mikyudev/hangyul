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
    <div className="min-h-screen bg-[#F4F8FC] text-[#14233A]">
      <div className="border-b border-[#DCE6F2] bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div className="flex items-center gap-5">
            <BrandMark />
            <div className="hidden h-8 w-px bg-[#DCE6F2] sm:block" />
            <div className="hidden items-center gap-2 text-[15px] text-[#4E6074] sm:flex">
              <Building2 className="h-4 w-4 text-[#5792CF]" />
              관리자 로그인
            </div>
          </div>
          <a
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-[#D8E3EF] bg-white px-4 py-2 text-[14px] text-[#4E6074] transition hover:border-[#BBD2EA] hover:text-[#2467B2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F7FD3]"
          >
            <ArrowLeft className="h-4 w-4" />
            서비스 소개로 돌아가기
          </a>
        </div>
      </div>

      <main className="admin-login-enter relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[360px] bg-[linear-gradient(180deg,#DCEEFF_0%,rgba(244,248,252,0)_100%)]" />
        <div className="pointer-events-none absolute left-[5%] top-28 h-72 w-72 rounded-full bg-[#BBDCFB]/45 blur-3xl" />
        <div className="pointer-events-none absolute right-[8%] top-36 h-80 w-80 rounded-full bg-[#DDE9D8]/60 blur-3xl" />

        <div className="relative mx-auto max-w-[1180px] px-5 py-10 sm:px-8 lg:py-16">
          <div className="mb-8 rounded-[30px] border border-[#DCE6F2] bg-white/82 px-6 py-5 shadow-[0_18px_60px_-52px_rgba(28,64,108,0.38)]">
            <p className="text-[13px] uppercase tracking-[0.16em] text-[#5792CF]">
              Hangyeol Admin Portal
            </p>
            <div className="mt-2 flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
              <div>
                <h1
                  className="text-[32px] tracking-[-0.045em] text-[#14233A] sm:text-[40px]"
                  style={{ fontWeight: 760 }}
                >
                  시설 운영자를 위한 안전한 접속
                </h1>
                <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#5D6B7B]">
                  한결 관리자 페이지는 입소자 기록과 보호자 메시지를 다루는 업무
                  공간입니다. 인증된 계정으로 로그인해 주세요.
                </p>
              </div>
              <div className="rounded-2xl bg-[#EEF6FF] px-4 py-3 text-[13px] text-[#2467B2]">
                평일 09:00-18:00 운영팀 지원
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(340px,0.72fr)]">
            <div className="space-y-5">
              <LoginCard onLogin={handleLogin} />
              <ProcessHint />
            </div>
            <HelpPanel />
          </div>
        </div>
      </main>

      <footer className="border-t border-[#DCE6F2] bg-white">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-2 px-5 py-6 text-[13px] text-[#6B7785] sm:px-8 md:flex-row md:items-center md:justify-between">
          <span>© 2026 한결. 안전한 돌봄 소통을 위한 관리자 서비스.</span>
          <span>로그인 관련 문의: pyokyungbo@gmail.com</span>
        </div>
      </footer>
    </div>
  );
}
