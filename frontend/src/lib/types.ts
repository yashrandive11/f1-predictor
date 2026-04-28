export interface CarPosition {
  driver_number: number;
  x: number;
  y: number;
  session_type: string;
}

export interface SessionState {
  type: string;
  lap: number;
  total_laps: number;
  status: "upcoming" | "live" | "completed";
}

export interface Session {
  type: string;
  name: string;
  start_time: string;
  status: "upcoming" | "live" | "completed";
}

export interface Race {
  round: number;
  name: string;
  circuit_id: string;
  location: string;
  date: string;
  country: string;
}

export interface WeekendResponse {
  race: Race | null;
  sessions: Session[];
  current_session: Session | null;
  next_session: Session | null;
}

export interface Driver {
  driver_id: string;
  driver_code: string;
  constructor_id: string;
  number: number;
}

export interface Prediction {
  driver_id: string;
  driver_code: string;
  constructor_id: string;
  number: number;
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

export interface TrackPath {
  circuit_id: string;
  name: string;
  points: [number, number][];
  bounds: { x_min: number; x_max: number; y_min: number; y_max: number };
}

export interface LivePositionsResponse {
  positions: CarPosition[];
  session_key: number | null;
  session_type: string | null;
  is_live: boolean;
}
