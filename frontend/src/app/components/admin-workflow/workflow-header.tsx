import { UploadCloud } from "lucide-react";
import { WorkflowCard } from "./workflow-ui";

export function WorkflowHeader() {
  return (
    <WorkflowCard className="overflow-hidden bg-[#FBFDFF] p-7 lg:p-8">
      <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF6FF] px-3 py-1.5 text-[14px] text-[#256FC1]">
        <UploadCloud className="h-4 w-4" />
        실무 송신 작업
      </div>
      <h1 className="mt-5 text-[40px] tracking-[-0.06em] text-[#14233A] sm:text-[52px]" style={{ fontWeight: 820 }}>
        문서 업로드 및 발송
      </h1>
      <p className="mt-4 max-w-3xl text-[18px] leading-relaxed text-[#5D6B7B]">
        문서를 업로드하고, AI 결과를 검토한 뒤 공통 내용은 묶어서 처리하고 보호자 메시지를 발송하세요.
      </p>
    </WorkflowCard>
  );
}
