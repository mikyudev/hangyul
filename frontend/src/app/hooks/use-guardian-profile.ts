import { useEffect, useState } from "react";
import { getCurrentUser, type CurrentUser } from "../lib/auth-api";

type UseGuardianProfileOptions = {
  fallbackName?: string;
};

function getDisplayName(user: CurrentUser | null, fallbackName: string) {
  return user?.nickname?.trim() || user?.name.trim() || fallbackName;
}

export function useGuardianProfile({ fallbackName = "보호자" }: UseGuardianProfileOptions = {}) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "ready" | "error">("idle");

  useEffect(() => {
    let cancelled = false;
    setLoadState("loading");

    getCurrentUser()
      .then((nextUser) => {
        if (cancelled) return;
        setUser(nextUser);
        setLoadState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setLoadState("error");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return {
    user,
    guardianName: getDisplayName(user, fallbackName),
    loadState,
  };
}
