import { useMemo, type Dispatch, type SetStateAction } from "react";
import type { SortDirection, SortField } from "./workflow-cache";
import { pageSize, type UploadRow } from "./workflow-row-utils";

type UseWorkflowReviewTableArgs = {
  filteredRows: UploadRow[];
  page: number;
  sortField: SortField;
  sortDirection: SortDirection;
  setPage: Dispatch<SetStateAction<number>>;
  setRows: Dispatch<SetStateAction<UploadRow[]>>;
  setSortField: Dispatch<SetStateAction<SortField>>;
  setSortDirection: Dispatch<SetStateAction<SortDirection>>;
};

export function useWorkflowReviewTable({
  filteredRows,
  page,
  sortField,
  sortDirection,
  setPage,
  setRows,
  setSortField,
  setSortDirection,
}: UseWorkflowReviewTableArgs) {
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pagedRows = filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const filteredSendableRows = useMemo(
    () => filteredRows.filter((row) => row.status !== "오류"),
    [filteredRows],
  );
  const filteredSendableCount = filteredSendableRows.length;
  const filteredSelectedCount = filteredSendableRows.filter((row) => row.selected).length;

  const toggleRowChecked = (id: string) => {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== id) return row;
        if (row.status === "오류") return row;
        return { ...row, selected: !row.selected };
      }),
    );
  };

  const clearSelection = () => {
    setRows((current) => current.map((row) => (row.selected ? { ...row, selected: false } : row)));
  };

  const toggleAllChecked = () => {
    const targetIds = new Set(filteredSendableRows.map((row) => row.id));
    const allSelected =
      filteredSendableCount > 0 && filteredSelectedCount === filteredSendableCount;

    setRows((current) =>
      current.map((row) => {
        if (!targetIds.has(row.id)) return row;
        return { ...row, selected: !allSelected };
      }),
    );
  };

  const updateSort = (field: SortField) => {
    const nextDirection =
      sortField === field
        ? sortDirection === "asc"
          ? "desc"
          : "asc"
        : field === "updatedAt"
          ? "desc"
          : "asc";
    setSortField(field);
    setSortDirection(nextDirection);
    setPage(1);
  };

  return {
    pageCount,
    currentPage,
    pagedRows,
    filteredSendableCount,
    filteredSelectedCount,
    toggleRowChecked,
    clearSelection,
    toggleAllChecked,
    updateSort,
  };
}
