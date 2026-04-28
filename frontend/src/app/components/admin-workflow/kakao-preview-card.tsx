import { ClipboardCheck, Heart, MessageCircle, Send } from "lucide-react";
import { previewMetrics } from "./mock-data";
import { WorkflowCard, WorkflowSectionHeader } from "./workflow-ui";

export function KakaoPreviewPanel() {
  return (
    <div className="space-y-5">
      <WorkflowCard className="overflow-hidden p-5">
        <WorkflowSectionHeader
          eyebrow="Guardian Preview"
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
              <p className="text-[12px] text-[#6B7785]">오후 2:30 발송 예정</p>
            </div>
          </div>

          <article className="rounded-[28px] bg-white p-5 shadow-[0_24px_70px_-42px_rgba(48,68,90,0.45)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-[24px] leading-snug tracking-[-0.04em] text-[#14233A]" style={{ fontWeight: 820 }}>
                  <span className="text-[#277A55]">[오늘 리포트]</span> 김영숙 어르신
                  <br />
                  <span className="text-[#277A55]">전반적으로 양호해요</span>
                </h3>
              </div>
              <div className="hidden h-28 w-28 shrink-0 rounded-[30px] bg-[radial-gradient(circle_at_50%_35%,#F8E3D9_0%,#F8E3D9_18%,transparent_19%),linear-gradient(135deg,#EEF8EC,#DCEBDD)] sm:block" />
            </div>

            <div className="mt-6 flex items-center gap-2 text-[19px] text-[#14233A]" style={{ fontWeight: 780 }}>
              <span className="h-0 w-0 border-y-[9px] border-l-[15px] border-y-transparent border-l-[#3BB07A]" />
              오늘 상태 안내
            </div>

            <div className="mt-4 divide-y divide-dashed divide-[#DCE6F2]">
              {previewMetrics.map((metric) => (
                <div key={metric.label} className="flex items-center gap-4 py-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF7F0] text-[#3A9B6D]">
                    <metric.icon className="h-6 w-6" />
                  </span>
                  <span className="w-20 text-[17px] text-[#14233A]" style={{ fontWeight: 760 }}>
                    {metric.label}
                  </span>
                  <span className="rounded-2xl bg-[#EAF7F0] px-4 py-2 text-[17px] text-[#277A55]" style={{ fontWeight: 760 }}>
                    {metric.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-[24px] bg-[linear-gradient(135deg,#F3FAF5,#F7FBFD)] p-5 text-[17px] leading-relaxed text-[#4A4F56]">
              오늘 하루 전반적으로 컨디션이 좋았어요. 산책 시 기분 좋게 웃으셨고,
              식사도 잘 하셨습니다.
            </div>

            <button className="mt-5 h-14 w-full rounded-[22px] bg-[#43B77D] text-[20px] text-white shadow-[0_18px_34px_-24px_rgba(67,183,125,0.8)]" style={{ fontWeight: 800 }}>
              리포트 확인하기
            </button>

            <div className="mt-5 flex items-center gap-3 rounded-[22px] border border-[#E1EAF4] p-3">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF7F0] text-[#3A9B6D]">
                <ClipboardCheck className="h-7 w-7" />
              </span>
              <div>
                <p className="text-[14px] text-[#667486]">오늘의 상태 요약</p>
                <p className="text-[17px] text-[#14233A]" style={{ fontWeight: 780 }}>
                  양호 / 복약 완료 / 특이사항 없음
                </p>
              </div>
            </div>
          </article>
        </div>
      </WorkflowCard>

      <WorkflowCard className="p-5">
        <WorkflowSectionHeader eyebrow="Send Action" title="송신 작업" />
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
