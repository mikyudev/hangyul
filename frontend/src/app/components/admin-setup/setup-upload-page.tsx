import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { UploadDropzone } from "./upload-dropzone";
import { ValidationPreviewTable } from "./preview-table";
import { guardianRows, residentRows } from "./mock-data";
import { SetupCard } from "./setup-ui";
import type { SetupKind } from "./types";

const residentTemplate =
  "입소자 이름,생년월일,성별,층,호실,입소일\n김옥자,1941.03.12,여,3층,305호,2024.11.08";

const guardianTemplate =
  "보호자 이름,연락처,관계,연결할 입소자,수신 채널\n김영희,010-2384-7291,딸,김옥자,알림톡";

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

  return (
    <div className="space-y-5">
      <SetupCard className="p-4 lg:p-5">
        <UploadDropzone
          title={`${title} 엑셀 파일 업로드`}
          description="파일을 끌어다 놓거나 버튼을 눌러 선택해 주세요. 업로드 후 아래에서 엑셀 시트처럼 데이터를 확인할 수 있습니다."
          templateName={isResident ? "hangyeol-resident-template.csv" : "hangyeol-guardian-template.csv"}
          templateCsv={isResident ? residentTemplate : guardianTemplate}
          fileName={fileName}
          onUpload={handleUpload}
        />
      </SetupCard>

      {fileName ? (
        <ValidationPreviewTable kind={kind} rows={rows} />
      ) : (
        <SetupCard className="p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#F4F6F8] text-[#8A98A8]">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-[22px] text-[#172033]" style={{ fontWeight: 760 }}>
            업로드 후 미리보기 표가 표시됩니다.
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-[14px] leading-relaxed text-[#687383]">
            등록 전에 행 번호, 필수값, 중복 의심, 연결 상태를 표에서 확인할 수 있습니다.
          </p>
        </SetupCard>
      )}
    </div>
  );
}
