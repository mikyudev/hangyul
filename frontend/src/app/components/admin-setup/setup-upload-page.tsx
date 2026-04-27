import { useState } from "react";
import { FileSpreadsheet, Info } from "lucide-react";
import { UploadDropzone } from "./upload-dropzone";
import { ValidationPreviewTable } from "./preview-table";
import { guardianRows, residentRows } from "./mock-data";
import { SetupCard } from "./setup-ui";
import type { SetupKind } from "./types";

const residentTemplate =
  "입소자 이름,생년월일,성별,층/호실,입소일\n김옥자,1941.03.12,여,3층/305호,2024.11.08";

const guardianTemplate =
  "보호자 이름,연락처,관계,연결된 입소자,수신 채널\n김영희,010-2384-7291,딸,김옥자,알림톡";

type SetupUploadPageProps = {
  kind: SetupKind;
  onUploadedChange: (uploaded: boolean) => void;
};

export function SetupUploadPage({ kind, onUploadedChange }: SetupUploadPageProps) {
  const [fileName, setFileName] = useState<string>();
  const isResident = kind === "residents";
  const rows = isResident ? residentRows : guardianRows;

  const handleUpload = (file: File) => {
    setFileName(file.name);
    onUploadedChange(true);
  };

  const title = isResident ? "입소자 등록" : "보호자 등록";
  const description = isResident
    ? "엑셀 파일을 업로드하면 입소자 정보를 한 번에 등록할 수 있습니다."
    : "엑셀 파일을 업로드하면 보호자 정보를 한 번에 등록하고 입소자와 연결할 수 있습니다.";

  return (
    <div className="space-y-6">
      <SetupCard className="p-6 lg:p-8">
        <div className="grid gap-7 lg:grid-cols-[1fr_360px] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF6FF] px-3 py-1.5 text-[14px] text-[#256FC1]">
              Step {isResident ? "1" : "2"} of 2
            </div>
            <h1 className="mt-5 text-[42px] tracking-[-0.055em] text-[#14233A] sm:text-[54px]" style={{ fontWeight: 820 }}>
              {title}
            </h1>
            <p className="mt-4 max-w-2xl text-[19px] leading-relaxed text-[#5D6B7B]">{description}</p>
          </div>
          <div className="rounded-[26px] border border-[#DCE6F2] bg-[#FBFDFF] p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EDF7F1] text-[#4E8061]">
                <Info className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-[18px] tracking-[-0.03em] text-[#14233A]" style={{ fontWeight: 760 }}>
                  엑셀 업로드 안내
                </h2>
                <p className="mt-2 text-[14px] leading-relaxed text-[#667486]">
                  샘플 양식의 열 이름을 유지하면 검수 결과를 더 정확하게 확인할 수 있습니다.
                </p>
              </div>
            </div>
          </div>
        </div>
      </SetupCard>

      <SetupCard className="p-5 lg:p-7">
        <UploadDropzone
          title={`${title} 엑셀 파일 업로드`}
          description="파일을 이 영역에 끌어다 놓거나 버튼을 눌러 선택해 주세요. 업로드 후 아래에서 엑셀 시트처럼 데이터를 확인할 수 있습니다."
          templateName={isResident ? "hangyeol-resident-template.csv" : "hangyeol-guardian-template.csv"}
          templateCsv={isResident ? residentTemplate : guardianTemplate}
          fileName={fileName}
          onUpload={handleUpload}
        />
      </SetupCard>

      {fileName ? (
        <ValidationPreviewTable kind={kind} rows={rows} />
      ) : (
        <SetupCard className="p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#F4F8FC] text-[#8A98A8]">
            <FileSpreadsheet className="h-8 w-8" />
          </div>
          <h2 className="mt-5 text-[26px] tracking-[-0.04em] text-[#14233A]" style={{ fontWeight: 760 }}>
            업로드 후 미리보기 표가 표시됩니다.
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-[16px] leading-relaxed text-[#667486]">
            등록 전에 행 번호, 필수값, 중복 의심, 연결 상태를 큰 표에서 확인할 수 있습니다.
          </p>
        </SetupCard>
      )}
    </div>
  );
}
