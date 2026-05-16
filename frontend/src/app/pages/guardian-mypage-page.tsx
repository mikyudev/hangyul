import { LogOut, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { GuardianBottomNav } from "../components/guardian-bottom-nav";
import { GuardianEmptyMessage } from "../components/guardian-empty-message";
import { GuardianHeader } from "../components/guardian-header";
import { GuardianPageMain } from "../components/guardian-page-main";
import { useGuardianProfile } from "../hooks/use-guardian-profile";
import { logout as requestLogout } from "../lib/auth-api";
import { getResidentFacilityLabel } from "../lib/guardian-resident-utils";
import {
  listGuardianPortalResidents,
  type GuardianPortalResident,
} from "../lib/records-api";

export function GuardianMypagePage() {
  const { user, guardianName: displayName } = useGuardianProfile();
  const [residents, setResidents] = useState<GuardianPortalResident[]>([]);

  useEffect(() => {
    listGuardianPortalResidents()
      .then((response) => setResidents(response.residents))
      .catch(() => setResidents([]));
  }, []);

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
      <GuardianHeader guardianName={displayName} />

      <GuardianPageMain maxWidth="narrow" className="pb-24">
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
                      <span className="mt-1 block text-[14px] text-[#66758A]">{getResidentFacilityLabel(resident)}</span>
                    </span>
                    <UserRound className="h-6 w-6 text-[#23734F]" />
                  </div>
                ))
              ) : (
                <GuardianEmptyMessage>
                  연결된 어르신 정보를 불러오는 중입니다.
                </GuardianEmptyMessage>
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
      </GuardianPageMain>

      <GuardianBottomNav active="mypage" />
    </div>
  );
}
