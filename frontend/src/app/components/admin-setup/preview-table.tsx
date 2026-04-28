import { useMemo, useState } from "react";
import type {
  GuardianPreviewRow,
  PreviewFilter,
  ResidentPreviewRow,
  SetupKind,
  ValidationStatus,
} from "./types";
import { FilterTabs, SetupStatusBadge, UploadSummaryCard } from "./setup-ui";

type PreviewRow = ResidentPreviewRow | GuardianPreviewRow;

const normalStatus: ValidationStatus = "정상 등록 가능";
const duplicateStatuses: ValidationStatus[] = ["중복 의심", "중복 연결 의심"];

function isDuplicate(status: ValidationStatus) {
  return duplicateStatuses.includes(status);
}

function needsReview(status: ValidationStatus) {
  return status !== normalStatus;
}

function filterRows<T extends PreviewRow>(rows: T[], filter: PreviewFilter) {
  if (filter === "valid") return rows.filter((row) => row.validation === normalStatus);
  if (filter === "duplicate") return rows.filter((row) => isDuplicate(row.validation));
  if (filter === "needsReview") return rows.filter((row) => needsReview(row.validation));
  return rows;
}

function rowClass(status: ValidationStatus) {
  if (status === normalStatus) return "bg-white";
  if (isDuplicate(status)) return "bg-[#FFFBF4]";
  return "bg-[#FFF7F7]";
}

function summary(rows: PreviewRow[]) {
  const valid = rows.filter((row) => row.validation === normalStatus).length;
  const duplicate = rows.filter((row) => isDuplicate(row.validation)).length;
  return {
    total: rows.length,
    valid,
    duplicate,
    needsReview: rows.length - valid,
  };
}

export function ValidationPreviewTable({
  kind,
  rows,
}: {
  kind: SetupKind;
  rows: PreviewRow[];
}) {
  const [filter, setFilter] = useState<PreviewFilter>("all");
  const filteredRows = useMemo(() => filterRows(rows, filter), [rows, filter]);
  const stats = summary(rows);

  const labels =
    kind === "residents"
      ? {
          total: "총 업로드 행 수",
          valid: "등록 가능 인원",
          duplicate: "중복 의심 인원",
          needsReview: "수정 필요 인원",
        }
      : {
          total: "총 업로드 행 수",
          valid: "등록 가능 보호자 수",
          duplicate: "중복 의심 항목 수",
          needsReview: "연결/수정 필요 항목 수",
        };

  return (
    <div className="space-y-5">
      <UploadSummaryCard
        total={stats.total}
        valid={stats.valid}
        duplicate={stats.duplicate}
        needsReview={stats.needsReview}
        labels={labels}
      />

      <div className="rounded-[30px] border border-[#DCE6F2] bg-white p-5 shadow-[0_18px_60px_-52px_rgba(28,64,108,0.34)]">
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
          <div>
            <p className="text-[13px] uppercase tracking-[0.16em] text-[#5792CF]">Spreadsheet Preview</p>
            <h2 className="mt-2 text-[28px] tracking-[-0.04em] text-[#14233A]" style={{ fontWeight: 780 }}>
              업로드 데이터 미리보기
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[#667486]">
              등록 전에 행별 검수 결과를 확인해 주세요. 수정이 필요한 행은 배경색과 상태 배지로 표시됩니다.
            </p>
          </div>
          <FilterTabs value={filter} onChange={setFilter} />
        </div>

        <div className="mt-6 max-h-[460px] overflow-auto rounded-[24px] border border-[#DCE6F2]">
          <table className="min-w-[1050px] w-full border-collapse bg-white text-left">
            <thead className="sticky top-0 z-10 bg-[#F4F8FC] text-[15px] text-[#253B55]">
              {kind === "residents" ? <ResidentHeader /> : <GuardianHeader />}
            </thead>
            <tbody className="divide-y divide-[#E7EEF6] text-[15px] text-[#253B55]">
              {filteredRows.map((row) =>
                kind === "residents" ? (
                  <ResidentRow key={row.id} row={row as ResidentPreviewRow} />
                ) : (
                  <GuardianRow key={row.id} row={row as GuardianPreviewRow} />
                )
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ResidentHeader() {
  return (
    <tr>
      <th className="w-16 border-r border-[#DCE6F2] px-4 py-4 text-center">행</th>
      <th className="px-5 py-4">입소자 이름</th>
      <th className="px-5 py-4">생년월일</th>
      <th className="px-5 py-4">성별</th>
      <th className="px-5 py-4">층 / 호실</th>
      <th className="px-5 py-4">입소일</th>
      <th className="px-5 py-4">상태</th>
      <th className="px-5 py-4">검수 결과</th>
    </tr>
  );
}

function GuardianHeader() {
  return (
    <tr>
      <th className="w-16 border-r border-[#DCE6F2] px-4 py-4 text-center">행</th>
      <th className="px-5 py-4">보호자 이름</th>
      <th className="px-5 py-4">연락처</th>
      <th className="px-5 py-4">관계</th>
      <th className="px-5 py-4">연결된 입소자</th>
      <th className="px-5 py-4">수신 채널</th>
      <th className="px-5 py-4">상태</th>
      <th className="px-5 py-4">검수 결과</th>
    </tr>
  );
}

function ResidentRow({ row }: { row: ResidentPreviewRow }) {
  return (
    <tr className={`${rowClass(row.validation)} align-middle`}>
      <td className="border-r border-[#E7EEF6] px-4 py-5 text-center text-[#8A98A8]">{row.id}</td>
      <td className="px-5 py-5 text-[#14233A]" style={{ fontWeight: 720 }}>{row.name || "-"}</td>
      <td className="px-5 py-5">{row.birthDate || "필수값 없음"}</td>
      <td className="px-5 py-5">{row.gender}</td>
      <td className="px-5 py-5">{row.room}</td>
      <td className="px-5 py-5">{row.admissionDate}</td>
      <td className="px-5 py-5">{row.status}</td>
      <td className="px-5 py-5"><SetupStatusBadge status={row.validation} /></td>
    </tr>
  );
}

function GuardianRow({ row }: { row: GuardianPreviewRow }) {
  return (
    <tr className={`${rowClass(row.validation)} align-middle`}>
      <td className="border-r border-[#E7EEF6] px-4 py-5 text-center text-[#8A98A8]">{row.id}</td>
      <td className="px-5 py-5 text-[#14233A]" style={{ fontWeight: 720 }}>{row.name || "-"}</td>
      <td className="px-5 py-5">{row.phone || "필수값 없음"}</td>
      <td className="px-5 py-5">{row.relation}</td>
      <td className="px-5 py-5">{row.residentName}</td>
      <td className="px-5 py-5">{row.channel}</td>
      <td className="px-5 py-5">{row.status}</td>
      <td className="px-5 py-5"><SetupStatusBadge status={row.validation} /></td>
    </tr>
  );
}
