export const CONSTRUCTOR_COLORS: Record<string, string> = {
  red_bull: "#3671C6",
  ferrari: "#E8002D",
  mercedes: "#27F4D2",
  mclaren: "#FF8000",
  aston_martin: "#229971",
  alpine: "#FF87BC",
  williams: "#64C4FF",
  alphatauri: "#6692FF",
  red_bull_racing_b: "#6692FF",
  sauber: "#52E252",
  haas: "#B6BABD",
  alfa_romeo: "#C92D4B",
  unknown: "#888888",
};

export const CONSTRUCTOR_NAMES: Record<string, string> = {
  red_bull: "Red Bull Racing",
  ferrari: "Ferrari",
  mercedes: "Mercedes",
  mclaren: "McLaren",
  aston_martin: "Aston Martin",
  alpine: "Alpine",
  williams: "Williams",
  alphatauri: "RB",
  red_bull_racing_b: "RB",
  sauber: "Sauber",
  haas: "Haas",
  alfa_romeo: "Alfa Romeo",
};

export const DRIVER_NAMES: Record<string, string> = {
  max_verstappen: "Max Verstappen",
  lando_norris: "Lando Norris",
  oscar_piastri: "Oscar Piastri",
  charles_leclerc: "Charles Leclerc",
  lewis_hamilton: "Lewis Hamilton",
  george_russell: "George Russell",
  andrea_kimi_antonelli: "Kimi Antonelli",
  carlos_sainz: "Carlos Sainz",
  alexander_albon: "Alexander Albon",
  fernando_alonso: "Fernando Alonso",
  lance_stroll: "Lance Stroll",
  isack_hadjar: "Isack Hadjar",
  yuki_tsunoda: "Yuki Tsunoda",
  nico_hulkenberg: "Nico Hulkenberg",
  gabriel_bortoleto: "Gabriel Bortoleto",
  esteban_ocon: "Esteban Ocon",
  oliver_bearman: "Oliver Bearman",
  pierre_gasly: "Pierre Gasly",
  jack_doohan: "Jack Doohan",
  liam_lawson: "Liam Lawson",
};

export const FLAG_EMOJI: Record<string, string> = {
  AU: "🇦🇺", BH: "🇧🇭", SA: "🇸🇦", JP: "🇯🇵", CN: "🇨🇳",
  US: "🇺🇸", IT: "🇮🇹", MC: "🇲🇨", ES: "🇪🇸", CA: "🇨🇦",
  AT: "🇦🇹", GB: "🇬🇧", HU: "🇭🇺", BE: "🇧🇪", NL: "🇳🇱",
  AZ: "🇦🇿", SG: "🇸🇬", MX: "🇲🇽", BR: "🇧🇷", AE: "🇦🇪",
  QA: "🇶🇦",
};

export const MOCK_PREDICTIONS = [
  { driver_id: "max_verstappen", driver_code: "VER", constructor_id: "red_bull", number: 1, win_probability: 0.28, predicted_position: 1 },
  { driver_id: "lando_norris", driver_code: "NOR", constructor_id: "mclaren", number: 4, win_probability: 0.22, predicted_position: 2 },
  { driver_id: "oscar_piastri", driver_code: "PIA", constructor_id: "mclaren", number: 81, win_probability: 0.15, predicted_position: 3 },
  { driver_id: "charles_leclerc", driver_code: "LEC", constructor_id: "ferrari", number: 16, win_probability: 0.12, predicted_position: 4 },
  { driver_id: "lewis_hamilton", driver_code: "HAM", constructor_id: "ferrari", number: 44, win_probability: 0.10, predicted_position: 5 },
  { driver_id: "george_russell", driver_code: "RUS", constructor_id: "mercedes", number: 63, win_probability: 0.06, predicted_position: 6 },
  { driver_id: "carlos_sainz", driver_code: "SAI", constructor_id: "williams", number: 55, win_probability: 0.04, predicted_position: 7 },
  { driver_id: "fernando_alonso", driver_code: "ALO", constructor_id: "aston_martin", number: 14, win_probability: 0.03, predicted_position: 8 },
];
