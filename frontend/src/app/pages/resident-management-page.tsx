import { AdminFooter } from "../components/admin-dashboard/admin-footer";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import { ResidentManagementView } from "../components/admin-residents/resident-management-view";

export function ResidentManagementPage() {
  return (
    <div className="bg-white text-[#172033]">
      <div className="flex min-h-[var(--app-vh)] items-start">
        <AdminSidebar />
        <main className="admin-dashboard-enter flex-1 min-w-0">
          <div className="w-full px-5 py-0 sm:px-8 lg:py-0">
            <ResidentManagementView />
          </div>
        </main>
      </div>
      <AdminFooter />
    </div>
  );
}
