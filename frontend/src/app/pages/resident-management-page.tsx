import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import { ResidentManagementView } from "../components/admin-residents/resident-management-view";

export function ResidentManagementPage() {
  return (
    <div className="min-h-screen bg-white text-[#172033]">
      <div className="flex items-start">
        <AdminSidebar />
        <main className="admin-dashboard-enter flex-1 min-w-0">
          <div className="w-full px-5 py-0 sm:px-8 lg:py-0">
            <ResidentManagementView />
          </div>
        </main>
      </div>

      <footer className="border-t border-[#D8DEE8] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-6 text-[13px] text-[#687383] sm:px-8 md:flex-row md:items-center md:justify-between lg:pl-[calc(248px+2rem)]">
          <span>
            © 2026 한결 관리자 포털. 입소자와 보호자 정보를 안전하게 관리합니다.
          </span>
          <span>운영 지원: pyokyungbo@gmail.com</span>
        </div>
      </footer>
    </div>
  );
}
