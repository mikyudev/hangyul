import { ChangeEvent, DragEvent, useRef, useState } from "react";
import { Download, FileSpreadsheet, UploadCloud } from "lucide-react";

type UploadDropzoneProps = {
  title: string;
  description: string;
  templateName: string;
  templateCsv: string;
  fileName?: string;
  disabled?: boolean;
  onUpload: (file: File) => void;
};

export function UploadDropzone({
  title,
  description,
  templateName,
  templateCsv,
  fileName,
  disabled = false,
  onUpload,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const templateHref = `data:text/csv;charset=utf-8,${encodeURIComponent(templateCsv)}`;

  const handleFile = (file?: File) => {
    if (!file || disabled) return;
    onUpload(file);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    handleFile(event.dataTransfer.files?.[0]);
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        if (disabled) return;
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`border-2 border-dashed p-5 text-center transition sm:p-6 ${
        disabled
          ? "border-[#D8DEE8] bg-[#F4F6F8] opacity-75"
          : isDragging
            ? "border-[#263247] bg-[#EEF1F5]"
            : "border-[#B8C2D0] bg-[#FAFBFC]"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls"
        className="sr-only"
        onChange={handleInputChange}
        disabled={disabled}
      />

      <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#EEF1F5] text-[#263247]">
        <UploadCloud className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-[22px] text-[#172033]" style={{ fontWeight: 780 }}>
        {title}
      </h2>
      <p className="mx-auto mt-2 max-w-2xl text-[14px] leading-relaxed text-[#596371]">
        {description}
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (!disabled) inputRef.current?.click();
          }}
          disabled={disabled}
          className="inline-flex h-11 items-center gap-2 bg-[#263247] px-4 text-[14px] text-white transition hover:bg-[#172033] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247] disabled:cursor-not-allowed disabled:bg-[#9AA3AF]"
          style={{ fontWeight: 720 }}
        >
          <FileSpreadsheet className="h-5 w-5" />
          엑셀 파일 선택
        </button>
        <a
          href={templateHref}
          download={templateName}
          className="inline-flex h-11 items-center gap-2 border border-[#C9D1DC] bg-white px-4 text-[14px] text-[#4E5866] transition hover:bg-[#F4F6F8]"
        >
          <Download className="h-5 w-5" />
          양식 다운로드
        </a>
      </div>

      <div className="mt-5 border border-[#D8DEE8] bg-white px-4 py-3 text-[13px] text-[#687383]">
        업로드 가능 파일: <strong className="text-[#172033]">.xlsx / .xls</strong>
        {fileName && (
          <span className="ml-2 text-[#263247]">현재 선택됨: {fileName}</span>
        )}
      </div>
    </div>
  );
}
