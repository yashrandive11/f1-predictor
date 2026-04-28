const TEAM_COLORS: Record<string, string> = {
  red_bull: "#3671C6",
  mclaren: "#FF8000",
  ferrari: "#E8002D",
  mercedes: "#27F4D2",
  aston_martin: "#229971",
  williams: "#64C4FF",
  red_bull_racing_b: "#6692FF",
  sauber: "#52E252",
  haas: "#B6BABD",
  alpine: "#FF87BC",
};

export function getTeamColor(constructorId: string): string {
  return TEAM_COLORS[constructorId] ?? "#FFFFFF";
}
