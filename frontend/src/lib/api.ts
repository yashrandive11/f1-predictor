const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function fetchJSON<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { next: { revalidate: 15 } });
  if (!res.ok) throw new Error(`API ${path} returned ${res.status}`);
  return res.json();
}

export async function postJSON<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`API ${path} returned ${res.status}`);
  return res.json();
}

export interface Driver {
  driver_id: string;
  driver_code: string;
  constructor_id: string;
  number: number;
}

export interface Race {
  round: number;
  name: string;
  circuit_id: string;
  location: string;
  date: string;
  country: string;
  status?: "completed" | "current" | "upcoming";
}

export interface Prediction {
  driver_id: string;
  driver_code: string;
  constructor_id: string;
  number: number;
  circuit_id: string;
  win_probability: number;
  predicted_position: number;
}

export interface PredictionsResponse {
  race: Race | null;
  phase: string;
  predictions: Prediction[];
  qualifying_results: unknown[];
  live_session: { key: number; type: string; live: boolean } | null;
  last_updated: string | null;
}

export interface CalendarResponse {
  season: number;
  races: Race[];
  current_round: number;
}

export interface Metrics {
  winner_accuracy_cv: number;
  winner_accuracy_cv_std: number;
  roc_auc: number;
  brier_score: number;
  podium_hit_rate: number;
  n_samples: number;
  n_races: number;
}

export interface HealthResponse {
  status: string;
  model_trained: boolean;
  metrics: Metrics;
  ts: string;
}

export interface SchedulerStatus {
  polls: number;
  last_poll: string | null;
  live: boolean;
  session_key: number | null;
  errors: number;
  scheduler_running: boolean;
}
