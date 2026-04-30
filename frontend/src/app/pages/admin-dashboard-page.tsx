import { AdminFooter } from "../components/admin-dashboard/admin-footer";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import { DashboardHomeRedesign } from "../components/admin-dashboard/dashboard-home-redesign";

export function AdminDashboardPage() {
  return (
    <div className="bg-slate-50 text-[#172033]">
      <div className="flex min-h-[var(--app-vh)] items-start">
        <AdminSidebar />
        <main className="admin-dashboard-enter min-w-0 flex-1">
          <div className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 lg:py-9">
            <DashboardHomeRedesign />
          </div>
        </main>
      </div>
      <AdminFooter />
    </div>
  );
}
