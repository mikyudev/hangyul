import { CalendarDays, FileText, Home, LogOut, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { GuardianNotificationButton } from "../components/guardian-notification";
import { GuardianUserMenu } from "../components/guardian-user-menu";
import { getCurrentUser, logout as requestLogout, type CurrentUser } from "../lib/auth-api";
import {
  listGuardianPortalResidents,
  type GuardianPortalResident,
} from "../lib/records-api";

const BRAND_NAME = "한결";

function HangyeolTreeLogo({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 128 178" aria-hidden="true" focusable="false">
      <path d="M64 160V16" stroke="currentColor" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path
        fill="currentColor"
        d="M64 44C51.5 30.5 38.5 30.5 26.5 34.5C33 53.5 48.5 62 64 61.5C79.5 62 95 53.5 101.5 34.5C89.5 30.5 76.5 30.5 64 44Z"
      />
      <path
        fill="currentColor"
        d="M64 79C46.5 60.5 29.5 60 15.5 66.5C25 91 43.5 102 64 101C84.5 102 103 91 112.5 66.5C98.5 60 81.5 60.5 64 79Z"
      />
      <path
        fill="currentColor"
        d="M64 116C42.5 91.5 20 91.5 4.5 100C18 130 40.5 143 64 140.5C87.5 143 110 130 123.5 100C108 91.5 85.5 91.5 64 116Z"
      />
    </svg>
  );
}

export function GuardianMypagePage() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [residents, setResidents] = useState<GuardianPortalResident[]>([]);

  useEffect(() => {
    getCurrentUser().then(setUser).catch(() => undefined);
    listGuardianPortalResidents()
      .then((response) => setResidents(response.residents))
      .catch(() => setResidents([]));
  }, []);

  const displayName = user?.nickname?.trim() || user?.name.trim() || "보호자";

  const handleLogout = async () => {
    try {
      await requestLogout();
    } catch {
      // 로그아웃 요청이 실패해도 보호자 화면에서는 세션 종료 흐름을 계속 진행한다.
    }
    window.location.href = "/guardian/signup";
  };

  return (
    <div className="min-h-[var(--app-vh)] bg-white text-[#101A2E]">
      <header className="sticky top-0 z-30 border-b border-[#C8D3DF] bg-white">
        <div className="mx-auto flex min-h-[78px] w-full max-w-[1440px] items-center px-5">
          <a href="/guardian/portal" className="flex items-center gap-3">
            <HangyeolTreeLogo className="h-9 w-7 text-[#10241D]" />
            <span className="text-[25px] text-[#0C1E39]" style={{ fontWeight: 900 }}>
              {BRAND_NAME}
            </span>
          </a>
          <nav className="ml-auto hidden h-[78px] items-center gap-8 whitespace-nowrap text-[16px] text-[#17233C] md:flex" style={{ fontWeight: 820 }}>
            <a href="/guardian/portal" className="flex items-center gap-2">
              <Home className="h-5 w-5 text-[#5A6880]" />홈
            </a>
            <a href="/guardian/portal/records" className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#5A6880]" />
              기록
            </a>
            <a href="/guardian/portal/programs" className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-[#5A6880]" />
              프로그램 일정
            </a>
            <a href="/guardian/portal/insights" className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#5A6880]" />
              변화 리포트
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-3 md:ml-8">
            <GuardianNotificationButton />
            <GuardianUserMenu name={displayName} className="hidden md:block" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1180px] px-5 py-6 pb-24">
        <section className="rounded-[14px] border border-[#C6D1DE] bg-[#F8FAFC] p-6 md:p-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-[14px] bg-[#E1F1E8] text-[#23734F]">
              <UserRound className="h-10 w-10" />
            </span>
            <div>
              <p className="text-[15px] text-[#23734F]" style={{ fontWeight: 850 }}>
                마이페이지
              </p>
              <h1 className="mt-1 text-[34px] text-[#07162E]" style={{ fontWeight: 940 }}>
                {displayName}님
              </h1>
              <p className="mt-2 text-[15px] text-[#526072]">{user?.email ?? "계정 정보를 확인 중입니다."}</p>
            </div>
          </div>
        </section>

        <section className="mt-6">
          <div className="rounded-[12px] border border-[#C6D1DE] bg-white p-5">
            <h2 className="text-[22px] text-[#13233C]" style={{ fontWeight: 900 }}>
              연결된 어르신
            </h2>
            <div className="mt-4 space-y-3">
              {residents.length > 0 ? (
                residents.map((resident) => (
                  <div key={resident.residentId} className="flex items-center justify-between rounded-[10px] border border-[#E1E7EF] bg-[#F8FAFC] p-4">
                    <span>
                      <span className="block text-[18px] text-[#07162E]" style={{ fontWeight: 900 }}>
                        {resident.residentName}
                      </span>
                      <span className="mt-1 block text-[14px] text-[#66758A]">{resident.room ?? "생활실 정보 없음"}</span>
                    </span>
                    <UserRound className="h-6 w-6 text-[#23734F]" />
                  </div>
                ))
              ) : (
                <p className="rounded-[10px] border border-dashed border-[#C6D1DE] bg-[#F8FAFC] p-5 text-[15px] text-[#66758A]">
                  연결된 어르신 정보를 불러오는 중입니다.
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-[12px] border border-[#E7C6C2] bg-white p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[20px] text-[#13233C]" style={{ fontWeight: 900 }}>
                로그아웃
              </h2>
              <p className="mt-1 text-[14px] text-[#66758A]">
                공용 기기에서 사용하셨다면 로그아웃해 주세요.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                void handleLogout();
              }}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] border border-[#E7C6C2] bg-white px-4 text-[14px] text-[#B42318] transition hover:bg-[#FFF4F3]"
              style={{ fontWeight: 850 }}
            >
              <LogOut className="h-4 w-4" />
              로그아웃
            </button>
          </div>
        </section>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-[#D8E1EC] bg-white/96 px-5 pb-4 pt-3 shadow-[0_-14px_34px_-28px_rgba(17,24,39,0.45)] backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-[430px] grid-cols-3 text-center text-[12px] text-[#243247]">
          {[
            { icon: Home, label: "홈", href: "/guardian/portal" },
            { icon: CalendarDays, label: "일정", href: "/guardian/portal/programs" },
            { icon: UserRound, label: "마이", href: "/guardian/portal/mypage", active: true },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <a key={item.label} href={item.href} className="flex flex-col items-center gap-1">
                <Icon className={`h-7 w-7 ${item.active ? "text-[#23734F]" : "text-[#6B7789]"}`} />
                <span style={{ fontWeight: item.active ? 840 : 720 }}>{item.label}</span>
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
