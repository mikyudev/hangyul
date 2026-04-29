import { DashboardHeader } from "../components/admin-dashboard/dashboard-header";
import { FacilityInfoSection } from "../components/admin-mypage/facility-info-section";
import { SendTimeSection } from "../components/admin-mypage/send-time-section";

export function AdminMypagePage() {
  return (
    <div className="min-h-screen bg-[#F6F6F2] text-[#172033]">
      <DashboardHeader />

      <main className="admin-dashboard-enter">
        <div className="mx-auto max-w-[1320px] px-5 py-7 sm:px-8 lg:py-9">
          <section className="border border-[#D8DEE8] bg-white px-5 py-4 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.45)]">
            <p className="text-[12px] uppercase text-[#6E7786]">My Page</p>
            <h1 className="mt-1 text-[28px] text-[#172033]" style={{ fontWeight: 780 }}>
              마이페이지
            </h1>
            <p className="mt-1 text-[13px] text-[#677180]">
              시설 정보와 알림 발송 시각을 한 곳에서 관리합니다. 계정과 비밀번호는 운영팀이 발급·관리하므로 변경이 필요하면{" "}
              <a href="/admin/inquiry" className="text-[#256FC1] underline-offset-2 hover:underline">
                운영팀에 문의
              </a>
              해 주세요.
            </p>
          </section>

          <div className="mt-5 grid gap-5">
            <FacilityInfoSection />
            <SendTimeSection />
          </div>
        </div>
      </main>

      <footer className="border-t border-[#D8DEE8] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-6 text-[13px] text-[#687383] sm:px-8 md:flex-row md:items-center md:justify-between">
          <span>© 2026 한결 관리자 포털. 시설 계정 정보를 안전하게 관리합니다.</span>
          <span>운영 지원: pyokyungbo@gmail.com</span>
        </div>
      </footer>
    </div>
  );
}
