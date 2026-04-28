import { CheckCircle2 } from "lucide-react";

const steps = ["로그인", "온보딩", "입소자 등록", "보호자 등록", "파일 업로드 및 발송 관리"];

export function ProcessHint() {
  return (
    <div className="rounded-[26px] border border-[#DCE6F2] bg-white/82 px-5 py-4 shadow-[0_18px_60px_-52px_rgba(28,64,108,0.36)]">
      <div className="no-scrollbar flex items-center gap-3 overflow-x-auto">
        {steps.map((step, index) => (
          <div key={step} className="flex shrink-0 items-center gap-3">
            <div className="flex items-center gap-2 rounded-full bg-[#F4F8FC] px-3.5 py-2 text-[13px] text-[#4E6074]">
              <CheckCircle2 className="h-4 w-4 text-[#7FA68F]" />
              {step}
            </div>
            {index < steps.length - 1 && <span className="h-px w-5 bg-[#D5E1EC]" />}
          </div>
        ))}
      </div>
    </div>
  );
}
