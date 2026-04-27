import { DashboardHeader } from "../components/admin-dashboard/dashboard-header";
import { ExtractionSummary } from "../components/admin-workflow/extraction-summary";
import { KakaoPreviewPanel } from "../components/admin-workflow/kakao-preview-card";
import { UploadPanel } from "../components/admin-workflow/upload-panel";
import { WorkArea } from "../components/admin-workflow/work-area";
import { WorkflowHeader } from "../components/admin-workflow/workflow-header";
import { WorkflowProgressCard } from "../components/admin-workflow/workflow-progress-card";

export function AdminWorkflowPage() {
  return (
    <div className="min-h-screen bg-[#F4F8FC] text-[#14233A]">
      <DashboardHeader />

      <main className="admin-dashboard-enter relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[linear-gradient(180deg,#DDEEFF_0%,rgba(244,248,252,0)_100%)]" />
        <div className="pointer-events-none absolute left-[6%] top-32 h-72 w-72 rounded-full bg-[#BBDCFB]/40 blur-3xl" />
        <div className="pointer-events-none absolute right-[8%] top-64 h-80 w-80 rounded-full bg-[#DDE9D8]/60 blur-3xl" />

        <div className="relative mx-auto max-w-[1320px] space-y-6 px-5 py-7 sm:px-8 lg:py-9">
          <WorkflowHeader />
          <UploadPanel />
          <ExtractionSummary />

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px] 2xl:grid-cols-[minmax(0,1fr)_460px]">
            <WorkArea />
            <aside className="space-y-5 xl:sticky xl:top-[230px] xl:self-start">
              <WorkflowProgressCard />
              <KakaoPreviewPanel />
            </aside>
          </div>
        </div>
      </main>

      <footer className="border-t border-[#DCE6F2] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-6 text-[13px] text-[#6B7785] sm:px-8 md:flex-row md:items-center md:justify-between">
          <span>© 2026 한결 관리자 포털. 문서 검토와 보호자 송신 업무를 안전하게 진행합니다.</span>
          <span>운영 지원: contact@hangyeol.example</span>
        </div>
      </footer>
    </div>
  );
}
