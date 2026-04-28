"use client";
import { useEffect, useState, useCallback } from "react";
import { fetchJSON } from "@/lib/api";
import type { WeekendResponse } from "@/lib/types";

const POLL_MS = 30_000;

export function useWeekend() {
  const [data, setData] = useState<WeekendResponse | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetchJSON<WeekendResponse>("/api/weekend");
      setData(res);
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  return {
    race: data?.race ?? null,
    sessions: data?.sessions ?? [],
    currentSession: data?.current_session ?? null,
    nextSession: data?.next_session ?? null,
    error,
  };
}
