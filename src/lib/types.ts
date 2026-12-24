export interface Location {
  id: string;
  name: string;
  lat: number;
  lon: number;
  tz: string;
}

export interface Occurrence {
  id: string;
  typeId: string;
  category: string;
  name: string;
  date: string;
  month: string;
  adhik: boolean;
  paksha: string;
  tithiStart: number;
  tithiEnd: number;
  fastFrom: number;
  paranaFrom: number | null;
  paranaBy: number | null;
  isEkadashi: boolean;
  loreKey: string;
}

export interface FastLog {
  docId: string;
  uid: string;
  fastId: string;
  typeId: string;
  name: string;
  date: string;
  status: "fasted" | "not_fasted";
  levelId: string | null;
  levelName: string | null;
  points: number;
  loggedAt: string;
}

export interface Level {
  id: string;
  name: string;
  points: number;
  desc: string;
}

export interface Lore {
  story: string;
  phala: string;
}

export interface CustomCoords {
  lat: number;
  lon: number;
  tz: string;
}

export interface UserData {
  locationId?: string;
  custom?: CustomCoords | null;
  levelId?: string | null;
  /** First day this account started using Tapasvi, YYYY-MM-DD. History begins here. */
  since?: string | null;
}
