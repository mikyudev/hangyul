import { CheckCircle2 } from "lucide-react";

const steps = ["로그인", "정보 확인", "입소자 등록", "보호자 등록", "파일 업로드", "발송 관리"];

export function ProcessHint() {
  return (
    <div className="border border-[#DED6CA] bg-white/[0.72] px-4 py-3 shadow-[0_14px_34px_-32px_rgba(20,35,58,0.36)]">
      <div className="no-scrollbar flex items-center gap-3 overflow-x-auto" aria-label="관리자 업무 순서">
        {steps.map((step, index) => (
          <div key={step} className="flex shrink-0 items-center gap-3">
            <div className="flex items-center gap-2 bg-[#F4F6F1] px-3 py-1.5 text-[13px] text-[#4E5866]">
              <CheckCircle2 className="h-4 w-4 text-[#5D745F]" />
              {step}
            </div>
            {index < steps.length - 1 && <span className="h-px w-5 bg-[#D8DEE8]" />}
          </div>
        ))}
      </div>
    </div>
  );
}
