import { useEffect, useMemo, useState } from "react";
import {
  listGuardianPortalDetails,
  listGuardianPortalResidents,
  type GuardianPortalDetailSummary,
  type GuardianPortalResident,
} from "../lib/records-api";
import { useGuardianProfile } from "./use-guardian-profile";

export type GuardianResidentDetailLoadState = "idle" | "loading" | "ready" | "error";

type UseGuardianResidentDetailsOptions = {
  residentErrorMessage?: string;
  detailErrorMessage?: string;
};

function sortDetails(details: GuardianPortalDetailSummary[]) {
  return [...details].sort((a, b) => {
    const dateCompare = b.recordDate.localeCompare(a.recordDate);
    if (dateCompare !== 0) return dateCompare;
    return b.detailId - a.detailId;
  });
}

export function useGuardianResidentDetails({
  residentErrorMessage = "연결된 어르신 정보를 불러오지 못했습니다.",
  detailErrorMessage = "기록 목록을 불러오지 못했습니다.",
}: UseGuardianResidentDetailsOptions = {}) {
  const { guardianName } = useGuardianProfile();
  const [residents, setResidents] = useState<GuardianPortalResident[]>([]);
  const [selectedResidentId, setSelectedResidentId] = useState<number | null>(null);
  const [detailsByResidentId, setDetailsByResidentId] = useState<Record<number, GuardianPortalDetailSummary[]>>({});
  const [residentState, setResidentState] = useState<GuardianResidentDetailLoadState>("idle");
  const [detailState, setDetailState] = useState<GuardianResidentDetailLoadState>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    setResidentState("loading");
    setErrorMessage("");

    listGuardianPortalResidents()
      .then((response) => {
        if (cancelled) return;
        setResidents(response.residents);
        setSelectedResidentId(response.residents[0]?.residentId ?? null);
        setResidentState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setResidentState("error");
        setErrorMessage(residentErrorMessage);
      });

    return () => {
      cancelled = true;
    };
  }, [residentErrorMessage]);

  useEffect(() => {
    if (selectedResidentId === null) {
      setDetailState(residentState === "ready" ? "ready" : "idle");
      return;
    }

    if (detailsByResidentId[selectedResidentId]) {
      setDetailState("ready");
      return;
    }

    let cancelled = false;
    setDetailState("loading");
    setErrorMessage("");

    listGuardianPortalDetails(selectedResidentId)
      .then((response) => {
        if (cancelled) return;
        setDetailsByResidentId((current) => ({
          ...current,
          [selectedResidentId]: response.details,
        }));
        setDetailState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setDetailState("error");
        setErrorMessage(detailErrorMessage);
      });

    return () => {
      cancelled = true;
    };
  }, [detailErrorMessage, detailsByResidentId, residentState, selectedResidentId]);

  const selectedResident = useMemo(
    () => residents.find((resident) => resident.residentId === selectedResidentId) ?? null,
    [residents, selectedResidentId],
  );

  const selectedDetails = useMemo(() => {
    if (selectedResidentId === null) return [];
    return sortDetails(detailsByResidentId[selectedResidentId] ?? []);
  }, [detailsByResidentId, selectedResidentId]);

  const loadState: GuardianResidentDetailLoadState =
    residentState === "loading"
      ? "loading"
      : residentState === "error"
        ? "error"
        : selectedResidentId === null
          ? "ready"
          : detailState;

  return {
    guardianName,
    residents,
    selectedResident,
    selectedResidentId,
    selectedDetails,
    detailsByResidentId,
    residentState,
    detailState,
    loadState,
    errorMessage,
    isLoading: loadState === "loading",
    setSelectedResidentId,
  };
}
