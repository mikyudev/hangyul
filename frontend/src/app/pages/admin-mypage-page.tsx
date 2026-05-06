import { LogOut, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import { AdminFooter } from "../components/admin-dashboard/admin-footer";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import { FacilityInfoSection } from "../components/admin-mypage/facility-info-section";
import { FacilityFormSection } from "../components/admin-mypage/facility-form-section";
import { isBgmPlaying, subscribeBgm, toggleBgm } from "../lib/bgm";
import { logout as requestLogout } from "../lib/auth-api";
import kakaoBubble from "../../assets/kakao/kakao-bubble.svg";

export function AdminMypagePage() {
  const [bgmOn, setBgmOn] = useState(false);

  useEffect(() => {
    setBgmOn(isBgmPlaying());
    return subscribeBgm(setBgmOn);
  }, []);

  const handleToggleBgm = async () => {
    await toggleBgm();
  };

  const handleLogout = async () => {
    try {
      await requestLogout();
    } catch {
      // 백엔드 응답 실패해도 진행 (쿠키 만료/네트워크 오류 등)
    }
    window.location.href = "/admin/login";
  };

  return (
    <div className="bg-white text-[#172033]">
      <div className="flex min-h-[var(--app-vh)] items-start">
        <AdminSidebar />
        <main className="admin-dashboard-enter flex-1 min-w-0">
          <div className="mx-auto max-w-[1320px] px-5 py-7 sm:px-8 lg:py-9">
          <section className="border border-[#D8DEE8] bg-white px-5 py-4 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]">
            <h1 className="text-[28px] text-[#172033]" style={{ fontWeight: 780 }}>
              마이페이지
            </h1>
            <p className="mt-1 text-[13px] text-[#677180]">
              시설 정보를 한 곳에서 관리합니다. 계정과 비밀번호는 운영팀이 발급·관리하므로 변경이 필요하면{" "}
              <a
                href="http://pf.kakao.com/_xjWNjX/chat"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 align-middle text-[#3C1E1E] underline-offset-2 hover:underline"
              >
                <img src={kakaoBubble} alt="" aria-hidden className="h-4 w-4" />
                카카오톡 고객상담
              </a>
              으로 문의해 주세요.
            </p>
          </section>

          <div className="mt-5 grid gap-5">
            <FacilityInfoSection />
            <FacilityFormSection />

            <section className="border border-[#D8DEE8] bg-white px-5 py-4 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[14px] text-[#172033]" style={{ fontWeight: 720 }}>
                    배경음악
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#677180]">
                    작업 중 잔잔하게 흐르는 사내 BGM을 켜거나 끌 수 있어요.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleBgm}
                  aria-pressed={bgmOn}
                  className="inline-flex h-10 items-center justify-center gap-1.5 border border-[#D8DEE8] bg-white px-4 text-[13px] text-[#172033] transition hover:border-[#B8C2D2] hover:bg-[#F5F7FB]"
                  style={{ fontWeight: 720 }}
                >
                  {bgmOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                  {bgmOn ? "끄기" : "켜기"}
                </button>
              </div>
            </section>

            <section className="border border-[#D8DEE8] bg-white px-5 py-4 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[14px] text-[#172033]" style={{ fontWeight: 720 }}>
                    로그아웃
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#677180]">
                    공용 PC에서 사용하셨다면 사용 후 반드시 로그아웃해 주세요.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { void handleLogout(); }}
                  className="inline-flex h-10 items-center justify-center gap-1.5 border border-[#E2C5C5] bg-white px-4 text-[13px] text-[#B23A3A] transition hover:border-[#D8A8A8] hover:bg-[#FDF5F5]"
                  style={{ fontWeight: 720 }}
                >
                  <LogOut className="h-4 w-4" />
                  로그아웃
                </button>
              </div>
            </section>
          </div>
          </div>
        </main>
      </div>
      <AdminFooter />
    </div>
  );
}
