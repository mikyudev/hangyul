import { ChangeEvent, DragEvent, useRef, useState } from "react";
import { Download, FileSpreadsheet, UploadCloud } from "lucide-react";

type UploadDropzoneProps = {
  title: string;
  description: string;
  templateName: string;
  templateCsv: string;
  fileName?: string;
  onUpload: (file: File) => void;
};

export function UploadDropzone({
  title,
  description,
  templateName,
  templateCsv,
  fileName,
  onUpload,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const templateHref = `data:text/csv;charset=utf-8,${encodeURIComponent(templateCsv)}`;

  const handleFile = (file?: File) => {
    if (!file) return;
    onUpload(file);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFile(event.target.files?.[0]);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    handleFile(event.dataTransfer.files?.[0]);
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`rounded-[32px] border-2 border-dashed p-8 text-center transition ${
        isDragging ? "border-[#256FC1] bg-[#EEF6FF]" : "border-[#BBD2EA] bg-[#FBFDFF]"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls"
        className="sr-only"
        onChange={handleInputChange}
      />

      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[28px] bg-[#EEF6FF] text-[#256FC1]">
        <UploadCloud className="h-9 w-9" />
      </div>
      <h2 className="mt-6 text-[30px] tracking-[-0.04em] text-[#14233A]" style={{ fontWeight: 780 }}>
        {title}
      </h2>
      <p className="mx-auto mt-3 max-w-2xl text-[17px] leading-relaxed text-[#5D6B7B]">
        {description}
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex h-14 items-center gap-2 rounded-2xl bg-[#256FC1] px-6 text-[17px] text-white transition hover:bg-[#1F62AD] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F7FD3]"
          style={{ fontWeight: 720 }}
        >
          <FileSpreadsheet className="h-5 w-5" />
          엑셀 파일 선택
        </button>
        <a
          href={templateHref}
          download={templateName}
          className="inline-flex h-14 items-center gap-2 rounded-2xl border border-[#D8E3EF] bg-white px-6 text-[16px] text-[#4E6074] transition hover:border-[#BBD2EA] hover:text-[#256FC1]"
        >
          <Download className="h-5 w-5" />
          샘플 양식 다운로드
        </a>
      </div>

      <div className="mt-6 rounded-2xl bg-white px-5 py-4 text-[15px] text-[#667486] ring-1 ring-[#E1EAF4]">
        업로드 가능 파일: <strong className="text-[#14233A]">.xlsx / .xls</strong>
        {fileName && (
          <span className="ml-2 text-[#256FC1]">현재 선택됨: {fileName}</span>
        )}
      </div>
    </div>
  );
}
