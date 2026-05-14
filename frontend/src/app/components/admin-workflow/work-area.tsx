import { useMemo, useState } from "react";
import { Camera, CheckCircle2, Filter, PencilLine, Search, Sparkles } from "lucide-react";
import type { QuickFilter, ReviewGroup } from "./types";
import { GroupStatusBadge, WorkflowCard, WorkflowSectionHeader } from "./workflow-ui";

const filterTabs: Array<{ value: QuickFilter; label: string }> = [
  { value: "all", label: "전체 보기" },
  { value: "common", label: "공통내용 그룹" },
  { value: "special", label: "특이사항만" },
  { value: "individual", label: "입소자별 보기" },
];

const floorFilters = ["전체 층", "2층", "3층", "4층", "치매안심"];
const reviewGroups: ReviewGroup[] = [];

export function WorkArea() {
  const [filter, setFilter] = useState<QuickFilter>("all");
  const [floor, setFloor] = useState("전체 층");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedGroup = reviewGroups.find((group) => group.id === selectedId);

  const filteredGroups = useMemo(() => {
    return reviewGroups.filter((group) => {
      const matchesFilter = filter === "all" || group.type === filter;
      const matchesSearch =
        search.trim().length === 0 ||
        group.title.includes(search.trim()) ||
        group.residents.some((resident) => resident.includes(search.trim()));

      return matchesFilter && matchesSearch;
    });
  }, [filter, search]);

  return (
    <div className="space-y-5">
      <WorkflowCard className="p-6 lg:p-7">
        <WorkflowSectionHeader
          title="그룹 검토 및 필터"
          desc="비슷한 내용은 공통 그룹으로 묶고, 특이사항만 따로 확인해 검토 시간을 줄입니다."
        />

        <div className="mt-6 grid gap-4 xl:grid-cols-[1fr_260px]">
          <div className="flex flex-wrap gap-2">
            {filterTabs.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setFilter(tab.value)}
                className={`h-12 rounded-2xl px-4 text-[15px] transition ${
                  filter === tab.value
                    ? "bg-[#256FC1] text-white"
                    : "border border-[#DCE6F2] bg-white text-[#4E6074] hover:border-[#BBD2EA] hover:text-[#256FC1]"
                }`}
                style={{ fontWeight: 700 }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <label className="flex h-12 items-center rounded-2xl border border-[#DCE6F2] bg-white px-4 focus-within:border-[#2F7FD3] focus-within:ring-4 focus-within:ring-[#2F7FD3]/10">
            <Search className="h-5 w-5 text-[#8A98A8]" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="입소자명 검색"
              className="min-w-0 flex-1 bg-transparent px-3 text-[15px] outline-none placeholder:text-[#9AA9B6]"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 text-[14px] text-[#667486]">
            <Filter className="h-4 w-4" />
            층별 필터
          </span>
          {floorFilters.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFloor(item)}
              className={`rounded-full px-3.5 py-2 text-[13px] ${
                floor === item ? "bg-[#EDF7F1] text-[#4E8061]" : "bg-[#F4F8FC] text-[#667486]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </WorkflowCard>

      <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_440px]">
        <div className="space-y-4">
          {filteredGroups.map((group) => (
            <GroupedReviewCard
              key={group.id}
              group={group}
              selected={group.id === selectedId}
              onSelect={() => setSelectedId(group.id)}
            />
          ))}
          {filteredGroups.length === 0 ? (
            <WorkflowCard className="p-8 text-center text-[14px] leading-relaxed text-[#7A8898]">
              검토할 그룹이 없습니다.
            </WorkflowCard>
          ) : null}
        </div>
        <div className="space-y-5">
          {selectedGroup ? <ContentEditorPanel group={selectedGroup} /> : <EmptyEditorPanel />}
          <PhotoUploadPanel />
        </div>
      </div>
    </div>
  );
}

function GroupedReviewCard({
  group,
  selected,
  onSelect,
}: {
  group: ReviewGroup;
  selected: boolean;
  onSelect: () => void;
}) {
  const visibleResidents = group.residents.slice(0, 5);
  const hiddenCount = group.residents.length - visibleResidents.length;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`block w-full rounded-[28px] border bg-white p-5 text-left transition hover:-translate-y-0.5 hover:shadow-[0_20px_70px_-58px_rgba(28,64,108,0.55)] ${
        selected ? "border-[#256FC1] ring-4 ring-[#256FC1]/10" : "border-[#DCE6F2]"
      }`}
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[23px] tracking-[-0.04em] text-[#14233A]" style={{ fontWeight: 790 }}>
              {group.title}
            </h3>
            <GroupStatusBadge group={group} />
          </div>
          <p className="mt-3 text-[15px] leading-relaxed text-[#5D6B7B]">{group.summary}</p>
        </div>
        <div className="shrink-0 rounded-2xl bg-[#F4F8FC] px-4 py-3 text-center">
          <div className="text-[28px] leading-none tracking-[-0.05em] text-[#14233A]" style={{ fontWeight: 820 }}>
            {group.residents.length}
          </div>
          <div className="mt-1 text-[12px] text-[#7A8898]">적용 대상</div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {visibleResidents.map((resident) => (
          <span key={resident} className="rounded-full bg-[#F4F8FC] px-3 py-1.5 text-[13px] text-[#4E6074]">
            {resident}
          </span>
        ))}
        {hiddenCount > 0 && (
          <span className="rounded-full bg-[#EEF6FF] px-3 py-1.5 text-[13px] text-[#256FC1]">+{hiddenCount}명</span>
        )}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF6FF] px-3 py-2 text-[13px] text-[#256FC1]">
          <Sparkles className="h-4 w-4" />
          미리보기
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F8FC] px-3 py-2 text-[13px] text-[#4E6074]">
          <PencilLine className="h-4 w-4" />
          수정
        </span>
        {group.type === "common" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF7F1] px-3 py-2 text-[13px] text-[#4E8061]">
            <CheckCircle2 className="h-4 w-4" />
            그룹 전체 적용
          </span>
        )}
      </div>
    </button>
  );
}

function ContentEditorPanel({ group }: { group: ReviewGroup }) {
  return (
    <WorkflowCard className="p-6">
      <WorkflowSectionHeader title="수정 / 임시 저장" />
      <div className="mt-5 space-y-4">
        <label className="block">
          <span className="text-[14px] text-[#253B55]" style={{ fontWeight: 700 }}>제목</span>
          <input
            value={`[오늘 리포트] ${group.title}`}
            readOnly
            className="mt-2 h-[52px] w-full rounded-2xl border border-[#DCE6F2] bg-[#FBFDFF] px-4 text-[15px] text-[#14233A] outline-none"
          />
        </label>
        <label className="block">
          <span className="text-[14px] text-[#253B55]" style={{ fontWeight: 700 }}>본문 편집</span>
          <textarea
            defaultValue={`${group.summary}\n오늘 하루 전반적으로 안정적인 모습을 보이셨습니다. 보호자님께서 안심하실 수 있도록 주요 내용을 정리해 발송합니다.`}
            className="mt-2 min-h-[190px] w-full resize-none rounded-2xl border border-[#DCE6F2] bg-[#FBFDFF] p-4 text-[15px] leading-relaxed text-[#14233A] outline-none focus:border-[#2F7FD3] focus:ring-4 focus:ring-[#2F7FD3]/10"
          />
        </label>
        <div className="rounded-2xl bg-[#FFF9F1] px-4 py-3 text-[14px] leading-relaxed text-[#8A6330]">
          민감 정보 확인: 질병명, 주민번호, 보호자 연락처 등은 발송 전 반드시 확인해 주세요.
        </div>
        <div className="flex flex-wrap gap-2">
          {["전반 양호", "식사 확인", "복약 완료", "사진 첨부", "보호자 문의"].map((tag) => (
            <span key={tag} className="rounded-full bg-[#F4F8FC] px-3 py-1.5 text-[13px] text-[#4E6074]">#{tag}</span>
          ))}
        </div>
        <button className="h-12 rounded-2xl border border-[#DCE6F2] bg-white px-5 text-[15px] text-[#256FC1]" style={{ fontWeight: 720 }}>
          임시 저장
        </button>
      </div>
    </WorkflowCard>
  );
}

function EmptyEditorPanel() {
  return (
    <WorkflowCard className="p-6">
      <WorkflowSectionHeader title="수정 / 임시 저장" />
      <div className="mt-5 rounded-2xl border border-dashed border-[#DCE6F2] bg-[#FBFDFF] p-6 text-center text-[14px] text-[#7A8898]">
        선택된 검토 항목이 없습니다.
      </div>
    </WorkflowCard>
  );
}

function PhotoUploadPanel() {
  return (
    <WorkflowCard className="p-6">
      <WorkflowSectionHeader title="사진 첨부" desc="사진은 선택 사항입니다." />
      <div className="mt-5 rounded-[24px] border-2 border-dashed border-[#BBD2EA] bg-[#FBFDFF] p-5 text-center">
        <Camera className="mx-auto h-8 w-8 text-[#256FC1]" />
        <p className="mt-3 text-[15px] text-[#5D6B7B]">사진을 업로드하면 미리보기 메시지에 함께 표시됩니다.</p>
        <button className="mt-4 rounded-2xl bg-[#EEF6FF] px-4 py-2 text-[14px] text-[#256FC1]">사진 선택</button>
      </div>
      <div className="mt-4 rounded-2xl border border-dashed border-[#DCE6F2] bg-[#FBFDFF] p-5 text-center text-[13px] text-[#7A8898]">
        첨부된 사진이 없습니다.
      </div>
    </WorkflowCard>
  );
}
