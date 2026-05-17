import { FormEvent, useEffect, useMemo, useState, type MouseEvent as ReactMouseEvent } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Search,
  SlidersHorizontal,
  UserRound,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { AdminFooter } from "../components/admin-dashboard/admin-footer";
import { AdminSidebar } from "../components/admin-dashboard/admin-sidebar";
import {
  listGuardians,
  listResidentGuardianLinks,
  listResidents,
} from "../lib/management-api";

function deriveFloor(room: string | null | undefined): string {
  if (!room) return "";
  const trimmed = room.trim();
  const match = trimmed.match(/^(\d{1,2})\d{2}/);
  if (match) return `${match[1]}층`;
  if (/^[A-Za-z]/.test(trimmed)) return "치매안심";
  return "";
}

function dotDate(iso: string | null | undefined): string {
  return iso ? iso.replaceAll("-", ".") : "";
}

type SearchKind = "입소자" | "보호자";

type SearchItem = {
  id: string;
  kind: SearchKind;
  title: string;
  description: string;
  meta: string;
  href: string;
  icon: LucideIcon;
  tags: string[];
  locationTags: string[];
  searchText: string;
};

type SortKey = "relevance" | "name" | "kind" | "recent";
type FilterGroupId = "kind" | "status" | "location" | "relationship" | "careLevel";
type FilterGroup = {
  id: FilterGroupId;
  label: string;
  values: string[];
};

const ADMIN_NAVIGATION_EVENT = "hangyeol:admin-navigate";
const STATUS_FILTER_VALUES = ["알림톡 승인", "알림톡 미승인"];

const sortOptions: Array<{ key: SortKey; label: string }> = [
  { key: "relevance", label: "관련도순" },
  { key: "name", label: "이름순" },
  { key: "kind", label: "구분순" },
  { key: "recent", label: "최근순" },
];

const BASE_FILTER_GROUPS: FilterGroup[] = [
  {
    id: "kind",
    label: "구분",
    values: ["입소자", "보호자"],
  },
  {
    id: "status",
    label: "상태",
    values: STATUS_FILTER_VALUES,
  },
  {
    id: "location",
    label: "위치",
    values: [],
  },
  {
    id: "relationship",
    label: "관계",
    values: ["딸", "아들", "사위", "며느리", "손녀"],
  },
  {
    id: "careLevel",
    label: "등급",
    values: ["장기요양 1등급", "장기요양 2등급", "장기요양 3등급", "장기요양 4등급", "인지지원"],
  },
];

function navigateAdmin(href: string) {
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (current !== href) {
    window.history.pushState(null, "", href);
  }

  window.dispatchEvent(new Event(ADMIN_NAVIGATION_EVENT));
  window.scrollTo({ top: 0, behavior: "auto" });
}

function compareKoreanText(a: string, b: string) {
  return a.localeCompare(b, "ko-KR", { numeric: true });
}

function itemFreshness(item: SearchItem) {
  const dateMatch = item.meta.match(/\d{4}\.\d{2}\.\d{2}/);
  if (dateMatch) {
    return new Date(dateMatch[0].replaceAll(".", "-")).getTime();
  }

  if (item.id.includes("guardian")) return 50;
  if (item.id.includes("resident")) return 40;
  return 0;
}

function consentStatusFilterTag(status: string | null | undefined): string {
  return status === "CONSENTED" ? "알림톡 승인" : "알림톡 미승인";
}

function uniqueValues(values: Array<string | null | undefined>): string[] {
  return Array.from(new Set(values.map((value) => value?.trim()).filter((value): value is string => Boolean(value))));
}

function locationFilterTags(room: string | null | undefined): string[] {
  const trimmed = room?.trim();
  if (!trimmed) return [];
  return uniqueValues([deriveFloor(trimmed), trimmed]);
}

function sortLocationValues(values: string[]): string[] {
  return [...values].sort((a, b) => {
    const floorA = a.match(/^(\d+)층$/);
    const floorB = b.match(/^(\d+)층$/);
    if (floorA && floorB) return Number(floorA[1]) - Number(floorB[1]);
    if (floorA) return -1;
    if (floorB) return 1;
    return compareKoreanText(a, b);
  });
}

function createFilterGroupByValue(groups: FilterGroup[]) {
  return new Map<string, FilterGroupId>(
    groups.flatMap((group) => group.values.map((value) => [value, group.id] as const)),
  );
}

function getSelectedFiltersByGroup(filters: string[], filterGroupByValue: Map<string, FilterGroupId>) {
  return filters.reduce((groups, filter) => {
    const groupId = filterGroupByValue.get(filter);
    if (!groupId) return groups;

    const values = groups.get(groupId) ?? [];
    groups.set(groupId, [...values, filter]);
    return groups;
  }, new Map<FilterGroupId, string[]>());
}

function itemMatchesSelectedFilterGroups(
  item: SearchItem,
  selectedByGroup: Map<FilterGroupId, string[]>,
) {
  if (selectedByGroup.size === 0) return true;

  return Array.from(selectedByGroup.entries()).every(([groupId, values]) => {
    if (groupId === "kind") {
      return values.includes(item.kind);
    }

    if (groupId === "status") {
      return item.kind === "보호자" && values.some((value) => item.tags.includes(value));
    }

    return values.some((value) => item.tags.includes(value));
  });
}

function buildSearchText(item: Omit<SearchItem, "searchText">) {
  return [item.kind, item.title, item.description, item.meta, ...item.tags].join(" ").toLowerCase();
}

function relevanceScore(item: SearchItem, query: string, filters: string[]) {
  let score = 0;

  if (query.length > 0) {
    const title = item.title.toLowerCase();
    const meta = item.meta.toLowerCase();
    if (title === query) score += 50;
    if (title.includes(query)) score += 30;
    if (meta.includes(query)) score += 12;
  }

  filters.forEach((filter) => {
    if (item.kind === filter) score += 20;
    if (item.tags.includes(filter)) score += 10;
  });

  return score;
}

async function loadSearchItems(): Promise<SearchItem[]> {
  const [residentsResult, guardiansResult, residentGuardianLinksResult] = await Promise.all([
    listResidents(),
    listGuardians(),
    listResidentGuardianLinks(),
  ]);

  const residentGuardianTagSets = new Map<number, Set<string>>();
  const guardianResidentMap = new Map<
    number,
    Array<{ name: string; room: string | null; relationship: string | null; consentStatus?: string }>
  >();

  for (const link of residentGuardianLinksResult.links) {
    if (link.relationship) {
      const tags = residentGuardianTagSets.get(link.residentId) ?? new Set<string>();
      tags.add(link.relationship);
      residentGuardianTagSets.set(link.residentId, tags);
    }

    const links = guardianResidentMap.get(link.guardianId) ?? [];
    links.push({
      name: link.residentName,
      room: link.room,
      relationship: link.relationship,
      consentStatus: link.consentStatus,
    });
    guardianResidentMap.set(link.guardianId, links);
  }

  const residentItems: SearchItem[] = residentsResult.residents.map((resident) => {
    const floor = deriveFloor(resident.room);
    const room = resident.room ?? "";
    const locations = locationFilterTags(resident.room);
    const admission = dotDate(resident.admittedAt);
    const baseItem: Omit<SearchItem, "searchText"> = {
      id: `resident-${resident.residentId}`,
      kind: "입소자",
      title: resident.name,
      description: [floor, room].filter(Boolean).join(" "),
      meta: admission ? `${admission} 입소` : "",
      href: `/admin/residents/${resident.residentId}`,
      icon: UserRound,
      locationTags: locations,
      tags: [
        "입소자",
        resident.name,
        ...locations,
        admission,
        ...(residentGuardianTagSets.has(resident.residentId)
          ? Array.from(residentGuardianTagSets.get(resident.residentId) ?? [])
          : []),
      ].filter(Boolean),
    };
    return {
      ...baseItem,
      searchText: buildSearchText(baseItem),
    };
  });

  const guardianItems: SearchItem[] = guardiansResult.guardians.map((guardian) => {
    const links = guardianResidentMap.get(guardian.guardianId) ?? [];
    const link = links[0];
    const linkLocations = uniqueValues(links.flatMap((item) => locationFilterTags(item.room)));
    const relationshipTags = uniqueValues(links.map((item) => item.relationship));
    const statusTags = uniqueValues(
      links.length > 0
        ? links.map((item) => consentStatusFilterTag(item.consentStatus))
        : [consentStatusFilterTag(undefined)],
    );

    const baseItem: Omit<SearchItem, "searchText"> = {
      id: `guardian-${guardian.guardianId}`,
      kind: "보호자",
      title: guardian.name,
      description: link
        ? `${link.name} 보호자${link.relationship ? ` · ${link.relationship}` : ""}`
        : link?.relationship ?? "",
      meta: guardian.phone,
      href: `/admin/guardians/${guardian.guardianId}`,
      icon: UsersRound,
      locationTags: linkLocations,
      tags: [
        "보호자",
        guardian.name,
        guardian.phone,
        ...relationshipTags,
        ...links.map((item) => item.name),
        ...statusTags,
        ...linkLocations,
      ].filter(Boolean),
    };
    return {
      ...baseItem,
      searchText: buildSearchText(baseItem),
    };
  });

  return [...residentItems, ...guardianItems];
}

function ResultIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#D7E1EC] bg-[#F8FAFC] text-[#486079]">
      <Icon className="h-5 w-5" />
    </span>
  );
}

export function AdminSearchPage() {
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get("q") ?? "");
  const [submittedQuery, setSubmittedQuery] = useState(query.trim());
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]);
  const [sortKey, setSortKey] = useState<SortKey>("relevance");
  const [items, setItems] = useState<SearchItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [hasLoadedItems, setHasLoadedItems] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const filterGroups = useMemo<FilterGroup[]>(() => {
    const locationValues = sortLocationValues(uniqueValues(items.flatMap((item) => item.locationTags)));
    return BASE_FILTER_GROUPS.map((group) =>
      group.id === "location"
        ? {
            ...group,
            values: locationValues,
          }
        : group,
    );
  }, [items]);
  const filterGroupByValue = useMemo(() => createFilterGroupByValue(filterGroups), [filterGroups]);
  const statusFiltersEnabled = selectedFilters.includes("보호자");

  useEffect(() => {
    setSelectedFilters((current) => {
      const next = current.filter((filter) => filterGroupByValue.has(filter));
      return next.length === current.length ? current : next;
    });
  }, [filterGroupByValue]);

  const searched = submittedQuery.length > 0 || selectedFilters.length > 0;

  useEffect(() => {
    if (!searched || hasLoadedItems || itemsLoading) return;
    void (async () => {
      setItemsLoading(true);
      setLoadError(null);
      try {
        const loaded = await loadSearchItems();
        setItems(loaded);
      } catch {
        setItems([]);
        setLoadError("검색 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
      } finally {
        setHasLoadedItems(true);
        setItemsLoading(false);
      }
    })();
  }, [searched, hasLoadedItems, itemsLoading]);

  const normalizedQuery = submittedQuery.toLowerCase();
  const results = useMemo(() => {
    if (!searched) return [];
    if (itemsLoading) return [];

    const selectedByGroup = getSelectedFiltersByGroup(selectedFilters, filterGroupByValue);
    const filtered = items.filter((item) => {
      const queryMatches = normalizedQuery.length === 0 || item.searchText.includes(normalizedQuery);
      const filterMatches = itemMatchesSelectedFilterGroups(item, selectedByGroup);

      return queryMatches && filterMatches;
    });

    return [...filtered].sort((a, b) => {
      if (sortKey === "name") return compareKoreanText(a.title, b.title);
      if (sortKey === "kind") return compareKoreanText(a.kind, b.kind) || compareKoreanText(a.title, b.title);
      if (sortKey === "recent") return itemFreshness(b) - itemFreshness(a) || compareKoreanText(a.title, b.title);

      return (
        relevanceScore(b, normalizedQuery, selectedFilters) -
          relevanceScore(a, normalizedQuery, selectedFilters) ||
        compareKoreanText(a.title, b.title)
      );
    });
  }, [filterGroupByValue, items, itemsLoading, normalizedQuery, searched, selectedFilters, sortKey]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextQuery = query.trim();
    if (loadError) {
      setHasLoadedItems(false);
    }
    setSubmittedQuery(nextQuery);
    const nextPath = nextQuery ? `/admin/search?q=${encodeURIComponent(nextQuery)}` : "/admin/search";
    window.history.replaceState(null, "", nextPath);
  }

  function toggleFilter(value: string) {
    setSelectedFilters((current) => {
      const selected = current.includes(value);
      const next = selected
        ? current.filter((item) => item !== value)
        : [...current, value];

      if (STATUS_FILTER_VALUES.includes(value) && !current.includes("보호자")) {
        return current;
      }

      if (value === "보호자" && selected) {
        return next.filter((item) => !STATUS_FILTER_VALUES.includes(item));
      }

      return next;
    });
  }

  function handleResultClick(event: ReactMouseEvent<HTMLAnchorElement>, href: string) {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }

    event.preventDefault();
    navigateAdmin(href);
  }

  return (
    <div className="bg-white text-[#172033]">
      <div className="flex min-h-[var(--app-vh)] items-start">
        <AdminSidebar />
        <main className="admin-dashboard-enter min-w-0 flex-1 bg-white">
          <div className="mx-auto flex min-h-[var(--app-vh)] max-w-[1320px] flex-col px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
            <section className="border-b border-[#E4EAF2] pb-7">
              <form onSubmit={handleSubmit} className="mx-auto grid max-w-[920px] gap-2 sm:grid-cols-[minmax(0,1fr)_96px]">
                <label className="relative flex h-12 items-center border border-[#CAD6E4] bg-white transition focus-within:border-[#55749A] focus-within:ring-4 focus-within:ring-[#55749A]/10">
                  <Search className="pointer-events-none ml-4 h-5 w-5 shrink-0 text-[#74859A]" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="입소자명, 보호자명, 호실, 연락처 검색"
                    className="h-full min-w-0 flex-1 bg-transparent px-3 text-[15px] text-[#142033] outline-none placeholder:text-[#9AA8B8]"
                  />
                  {query ? (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setSubmittedQuery("");
                        window.history.replaceState(null, "", "/admin/search");
                      }}
                      className="mr-2 flex h-8 w-8 items-center justify-center text-[#8B9AAD] transition hover:bg-[#F4F7FA] hover:text-[#40536A]"
                      aria-label="검색어 지우기"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : null}
                </label>
                <button
                  type="submit"
                  className="flex h-12 items-center justify-center bg-[#263247] px-5 text-[14px] text-white transition hover:bg-[#1E283A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263247]"
                  style={{ fontWeight: 780 }}
                >
                  검색
                </button>
              </form>

              <div className="mx-auto mt-4 flex max-w-[920px] flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setFiltersOpen((current) => !current)}
                  className="inline-flex h-9 items-center gap-2 border border-[#D8E0EA] bg-white px-3 text-[12.5px] text-[#3F4F63] transition hover:bg-[#F6F8FB]"
                  aria-expanded={filtersOpen}
                  style={{ fontWeight: 760 }}
                >
                  <SlidersHorizontal className="h-4 w-4 text-[#66778A]" />
                  필터
                  {selectedFilters.length > 0 ? (
                    <span className="bg-[#EEF3F8] px-2 py-0.5 text-[11px] text-[#53677C]">
                      {selectedFilters.length}
                    </span>
                  ) : null}
                  {filtersOpen ? (
                    <ChevronUp className="h-4 w-4 text-[#7A8898]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#7A8898]" />
                  )}
                </button>
                {selectedFilters.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setSelectedFilters([])}
                    className="h-9 border border-transparent px-2 text-[12.5px] text-[#7A8898] transition hover:bg-[#F4F7FA] hover:text-[#3F4F63]"
                    style={{ fontWeight: 720 }}
                  >
                    필터 초기화
                  </button>
                ) : null}
              </div>

              {filtersOpen ? (
                <div className="mx-auto mt-5 max-w-[920px] border-t border-[#EAF0F6] pt-5">
                  <div className="grid gap-3">
                    {filterGroups.filter((group) => group.values.length > 0).map((group) => (
                      <div key={group.label} className="flex flex-wrap items-center gap-2">
                        <span className="mr-2 w-12 shrink-0 text-[11px] text-[#A0AAB6]" style={{ fontWeight: 780 }}>
                          {group.label}
                        </span>
                        {group.values.map((value) => {
                          const active = selectedFilters.includes(value);
                          const disabled = group.id === "status" && !statusFiltersEnabled;
                          return (
                            <button
                              key={value}
                              type="button"
                              disabled={disabled}
                              onClick={() => toggleFilter(value)}
                              className={`inline-flex h-8 items-center justify-center rounded-full border px-3 text-[13px] transition ${
                                disabled
                                  ? "cursor-not-allowed border-[#E4E9F0] bg-[#F7F9FC] text-[#B4BFCC]"
                                  : active
                                  ? "border-[#496EB3] bg-[#557FE5] text-white shadow-[0_8px_20px_-16px_rgba(55,89,170,0.65)]"
                                  : "border-[#D8E0EA] bg-white text-[#3E4B5B] hover:border-[#B9C8D8] hover:bg-[#F8FAFC]"
                              }`}
                              style={{ fontWeight: active ? 760 : 620 }}
                            >
                              {value}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>

                  {selectedFilters.length > 0 ? (
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-[#EEF2F6] pt-3">
                      {selectedFilters.map((filter) => (
                        <button
                          key={filter}
                          type="button"
                          onClick={() => toggleFilter(filter)}
                          className="inline-flex h-7 items-center gap-1 border border-[#CBD7E5] bg-[#F7FAFD] px-2.5 text-[12px] text-[#4A5D72] transition hover:bg-white"
                        >
                          {filter}
                          <X className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </section>

            <section className="flex-1 pt-7">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-baseline gap-2">
                  <h2 className="text-[20px] text-[#172033]" style={{ fontWeight: 840 }}>
                    검색 결과
                  </h2>
                  {searched ? (
                    <span className="text-[12.5px] tabular-nums text-[#718093]">
                      {itemsLoading ? "불러오는 중" : `${results.length}건`}
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12px] text-[#8A97A7]" style={{ fontWeight: 760 }}>
                    정렬
                  </span>
                  <div className="inline-flex flex-wrap border border-[#D8E0EA] bg-white p-1">
                    {sortOptions.map((option) => {
                      const active = sortKey === option.key;
                      return (
                        <button
                          key={option.key}
                          type="button"
                          onClick={() => setSortKey(option.key)}
                          className={`h-8 px-3 text-[12.5px] transition ${
                            active
                              ? "bg-[#263247] text-white"
                              : "text-[#536174] hover:bg-[#F4F7FA] hover:text-[#172033]"
                          }`}
                          style={{ fontWeight: active ? 780 : 660 }}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {!searched ? (
                <div className="flex min-h-[360px] items-center justify-center border-y border-dashed border-[#D8E0EA] text-center text-[14px] text-[#7A8898]">
                  검색어와 필터를 기다리는 중
                </div>
              ) : itemsLoading ? (
                <div className="flex min-h-[360px] items-center justify-center border-y border-[#DCE3EC] text-center text-[14px] text-[#7A8898]">
                  검색 데이터를 불러오는 중입니다.
                </div>
              ) : loadError ? (
                <div className="flex min-h-[360px] flex-col items-center justify-center border-y border-[#DCE3EC] text-center">
                  <p className="text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                    검색 데이터를 불러오지 못했습니다.
                  </p>
                  <p className="mt-1 text-[13px] text-[#7A8898]">{loadError}</p>
                </div>
              ) : results.length > 0 ? (
                <div className="border-t border-[#DCE3EC]">
                  {results.map((item) => (
                    <a
                      key={item.id}
                      href={item.href}
                      onClick={(event) => handleResultClick(event, item.href)}
                      className="group flex items-center gap-4 border-b border-[#E5EAF1] bg-white px-1 py-4 transition hover:bg-[#F8FAFC]"
                    >
                      <ResultIcon icon={item.icon} />
                      <span className="min-w-0 flex-1">
                        <span className="mb-1 flex flex-wrap items-center gap-2">
                          <span className="text-[11.5px] text-[#6E8095]" style={{ fontWeight: 760 }}>
                            {item.kind}
                          </span>
                          <span className="h-1 w-1 rounded-full bg-[#C1CBD7]" aria-hidden />
                          <span className="truncate text-[12px] text-[#8290A1]">{item.meta}</span>
                        </span>
                        <span className="block truncate text-[15px] text-[#172033]" style={{ fontWeight: 780 }}>
                          {item.title}
                        </span>
                        <span className="mt-0.5 block truncate text-[13px] text-[#5C6979]">
                          {item.description}
                        </span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#91A0B0] transition group-hover:translate-x-0.5 group-hover:text-[#3F5878]" />
                    </a>
                  ))}
                </div>
              ) : (
                <div className="flex min-h-[360px] flex-col items-center justify-center border-y border-[#DCE3EC] text-center">
                  <p className="text-[15px] text-[#172033]" style={{ fontWeight: 760 }}>
                    검색 결과가 없습니다.
                  </p>
                  <p className="mt-1 text-[13px] text-[#7A8898]">검색어 또는 필터 조건을 다시 확인해 주세요.</p>
                </div>
              )}
            </section>
          </div>
          <AdminFooter />
        </main>
      </div>
    </div>
  );
}
