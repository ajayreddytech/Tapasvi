export interface City {
  id: string;
  name: string;
  lat: number;
  lon: number;
  tz: string;
}

export const CITIES: City[] = [
  { id: "toronto", name: "Toronto, Canada", lat: 43.6532, lon: -79.3832, tz: "America/Toronto" },
  { id: "vancouver", name: "Vancouver, Canada", lat: 49.2827, lon: -123.1207, tz: "America/Vancouver" },
  { id: "new-york", name: "New York, USA", lat: 40.7128, lon: -74.006, tz: "America/New_York" },
  { id: "chicago", name: "Chicago, USA", lat: 41.8781, lon: -87.6298, tz: "America/Chicago" },
  { id: "london", name: "London, UK", lat: 51.5072, lon: -0.1276, tz: "Europe/London" },
  { id: "mumbai", name: "Mumbai, India", lat: 19.076, lon: 72.8777, tz: "Asia/Kolkata" },
  { id: "delhi", name: "Delhi, India", lat: 28.6139, lon: 77.209, tz: "Asia/Kolkata" },
  { id: "vrindavan", name: "Vrindavan, India", lat: 27.58, lon: 77.7, tz: "Asia/Kolkata" },
  { id: "dubai", name: "Dubai, UAE", lat: 25.2048, lon: 55.2708, tz: "Asia/Dubai" },
  { id: "singapore", name: "Singapore", lat: 1.3521, lon: 103.8198, tz: "Asia/Singapore" },
  { id: "sydney", name: "Sydney, Australia", lat: -33.8688, lon: 151.2093, tz: "Australia/Sydney" },
];
