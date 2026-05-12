import { Heart, MessageCircle, Send } from "lucide-react";
import { WorkflowCard, WorkflowSectionHeader } from "./workflow-ui";

export function KakaoPreviewPanel() {
  return (
    <div className="space-y-5">
      <WorkflowCard className="overflow-hidden p-5">
        <WorkflowSectionHeader
          title="보호자 메시지 미리보기"
          desc="발송 전 보호자가 받는 메시지 형태를 확인합니다."
        />

        <div className="mt-5 rounded-[34px] bg-[#CFE0EF] p-4">
          <div className="mb-3 flex items-center gap-3 px-1">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7FBF8] text-[#4E8061]">
              <Heart className="h-6 w-6 fill-[#4E8061]/15" />
            </span>
            <div>
              <p className="text-[16px] text-[#30445A]" style={{ fontWeight: 760 }}>
                (알림) 한결
              </p>
            </div>
          </div>

          <article className="rounded-[28px] bg-white p-5 shadow-[0_24px_70px_-42px_rgba(48,68,90,0.45)]">
            <div className="rounded-[24px] border border-dashed border-[#DCE6F2] bg-[#FBFDFF] p-8 text-center">
              <p className="text-[16px] text-[#14233A]" style={{ fontWeight: 760 }}>
                미리보기할 발송 대상이 없습니다.
              </p>
              <p className="mt-2 text-[14px] leading-relaxed text-[#667486]">
                업로드 결과에서 입소자를 선택하면 백엔드 미리보기 내용이 표시됩니다.
              </p>
            </div>
          </article>
        </div>
      </WorkflowCard>

      <WorkflowCard className="p-5">
        <WorkflowSectionHeader title="송신 작업" />
        <div className="mt-5 grid gap-3">
          <button className="h-[52px] rounded-2xl border border-[#DCE6F2] bg-white px-5 text-[15px] text-[#4E6074]">임시 저장</button>
          <button className="h-[52px] rounded-2xl border border-[#BBD2EA] bg-[#EEF6FF] px-5 text-[15px] text-[#256FC1]">미리보기 확인</button>
          <button className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-[#256FC1] px-5 text-[17px] text-white" style={{ fontWeight: 760 }}>
            <Send className="h-5 w-5" />
            최종 송신
          </button>
          <button className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F4F8FC] px-5 py-3 text-[14px] text-[#667486]">
            <MessageCircle className="h-4 w-4" />
            테스트 발송
          </button>
        </div>
      </WorkflowCard>
    </div>
  );
}
