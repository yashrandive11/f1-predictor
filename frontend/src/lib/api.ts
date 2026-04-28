const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function fetchJSON<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`API ${path} returned ${res.status}`);
  return res.json();
}

export function getSSEUrl(): string {
  return `${BASE}/api/live/stream`;
}
