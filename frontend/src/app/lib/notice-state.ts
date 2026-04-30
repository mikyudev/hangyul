const READ_NOTICES_KEY = "hangyeol.notices.readIds";

export function getReadNoticeIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  const raw = window.localStorage.getItem(READ_NOTICES_KEY);
  if (!raw) return new Set();
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((value): value is string => typeof value === "string")) : new Set();
  } catch {
    return new Set();
  }
}

export function saveReadNoticeIds(ids: Set<string>) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(READ_NOTICES_KEY, JSON.stringify([...ids]));
}

export function markNoticeRead(id: string): Set<string> {
  const ids = getReadNoticeIds();
  if (ids.has(id)) return ids;
  ids.add(id);
  saveReadNoticeIds(ids);
  return ids;
}

export function markAllNoticesRead(allIds: string[]): Set<string> {
  const ids = new Set(allIds);
  saveReadNoticeIds(ids);
  return ids;
}
