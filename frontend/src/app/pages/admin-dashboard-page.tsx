import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import { AttentionActions } from "../components/admin-dashboard/attention-actions";
import { KpiSummary } from "../components/admin-dashboard/kpi-summary";
import { StatusCharts } from "../components/admin-dashboard/status-charts";

export function AdminDashboardPage() {
  return (
    <div className="min-h-screen bg-[#F6F6F2] text-[#172033]">
      <div className="flex">
        <AdminSidebar />
        <main className="admin-dashboard-enter flex-1 min-w-0">
          <div className="mx-auto max-w-[1320px] space-y-5 px-5 py-7 sm:px-8 lg:py-9">
            <KpiSummary />
            <StatusCharts />
            <AttentionActions />
          </div>
        </main>
      </div>

      <footer className="border-t border-[#D8DEE8] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-6 text-[13px] text-[#687383] sm:px-8 md:flex-row md:items-center md:justify-between">
          <span>
            © 2026 한결 관리자 포털. 매일 필요한 요양원 소통 업무만 빠르게
            확인합니다.
          </span>
          <span>운영 지원: pyokyungbo@gmail.com</span>
        </div>
      </footer>
    </div>
  );
}
