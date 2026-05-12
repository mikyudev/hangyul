import { FileSpreadsheet, UploadCloud } from "lucide-react";
import { WorkflowCard, WorkflowSectionHeader } from "./workflow-ui";

export function UploadPanel() {
  return (
    <WorkflowCard className="p-6 lg:p-7">
      <WorkflowSectionHeader
        title="문서 업로드"
        desc="상담일지, 간호일지, 생활일지를 업로드하면 AI가 입소자별 내용을 추출합니다."
      />

      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="rounded-[28px] border-2 border-dashed border-[#BBD2EA] bg-[#FBFDFF] p-7 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[24px] bg-[#EEF6FF] text-[#256FC1]">
            <UploadCloud className="h-8 w-8" />
          </div>
          <h3 className="mt-5 text-[25px] tracking-[-0.04em] text-[#14233A]" style={{ fontWeight: 780 }}>
            파일을 끌어오거나 선택해 주세요
          </h3>
          <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-[#667486]">
            .xlsx, .xls, .pdf 파일을 지원합니다. 여러 파일을 한 번에 업로드할 수 있습니다.
          </p>
          <button className="mt-6 inline-flex h-[52px] items-center gap-2 rounded-2xl bg-[#256FC1] px-6 text-[16px] text-white" style={{ fontWeight: 720 }}>
            <FileSpreadsheet className="h-5 w-5" />
            문서 선택
          </button>
        </div>

        <div className="flex min-h-[220px] items-center justify-center rounded-[22px] border border-[#E1EAF4] bg-[#FBFDFF] p-5 text-center text-[14px] leading-relaxed text-[#7A8898]">
          업로드된 문서가 없습니다.
        </div>
      </div>
    </WorkflowCard>
  );
}
