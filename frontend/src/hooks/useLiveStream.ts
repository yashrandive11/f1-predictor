"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { getSSEUrl } from "@/lib/api";
import type { CarPosition, SessionState } from "@/lib/types";

export interface LiveStreamState {
  positions: Map<number, CarPosition>;
  sessionState: SessionState | null;
  isLive: boolean;
  isConnected: boolean;
}

export function useLiveStream(): LiveStreamState {
  const [positions, setPositions] = useState<Map<number, CarPosition>>(new Map());
  const [sessionState, setSessionState] = useState<SessionState | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const esRef = useRef<EventSource | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryDelayRef = useRef(1000);

  const connect = useCallback(() => {
    if (esRef.current) {
      esRef.current.close();
    }
    const es = new EventSource(getSSEUrl());
    esRef.current = es;

    es.onopen = () => {
      setIsConnected(true);
      retryDelayRef.current = 1000;
    };

    es.addEventListener("position", (e: MessageEvent) => {
      const pos: CarPosition = JSON.parse(e.data);
      setPositions((prev) => {
        const next = new Map(prev);
        next.set(pos.driver_number, pos);
        return next;
      });
      setIsLive(true);
    });

    es.addEventListener("session", (e: MessageEvent) => {
      const state: SessionState = JSON.parse(e.data);
      setSessionState(state);
      setIsLive(state.status === "live");
    });

    es.addEventListener("heartbeat", () => {
      setIsLive(false);
    });

    es.onerror = () => {
      setIsConnected(false);
      setIsLive(false);
      es.close();
      esRef.current = null;
      const delay = retryDelayRef.current;
      retryDelayRef.current = Math.min(delay * 2, 30000);
      retryRef.current = setTimeout(connect, delay);
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      esRef.current?.close();
      if (retryRef.current) clearTimeout(retryRef.current);
    };
  }, [connect]);

  return { positions, sessionState, isLive, isConnected };
}
