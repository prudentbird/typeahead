export type Place = {
  id: number;
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
};

const API_BASE = "https://geocoding-api.open-meteo.com/v1/search";

type GeocodingResult = {
  id: number;
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
};

type GeocodingResponse = {
  results?: GeocodingResult[];
};

export async function searchPlaces(
  query: string,
  signal: AbortSignal
): Promise<Place[]> {
  const url = new URL(API_BASE);
  url.searchParams.set("name", query);
  url.searchParams.set("count", "8");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  const res = await fetch(url, { signal });

  if (!res.ok) {
    throw new Error(`Request failed with status ${res.status}`);
  }

  const data: GeocodingResponse = await res.json();

  return (data.results ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    country: r.country ?? "Unknown",
    admin1: r.admin1,
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}
