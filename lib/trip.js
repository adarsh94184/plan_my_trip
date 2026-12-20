export const TRIP_SEARCH_KEY = "tripSearch";
export const TRIP_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function buildTripSearch({ origin, destination, startDate, endDate }) {
  return {
    origin: { name: origin.name, lat: origin.lat, lon: origin.lon },
    destination: { name: destination.name, lat: destination.lat, lon: destination.lon },
    startDate,
    endDate,
    timestamp: Date.now(),
  };
}

export function saveTripSearch(trip) {
  sessionStorage.setItem(TRIP_SEARCH_KEY, JSON.stringify(trip));
}

export function loadTripSearch() {
  const raw = sessionStorage.getItem(TRIP_SEARCH_KEY);
  if (!raw) return null;
  return JSON.parse(raw);
}

export function clearTripSearch() {
  sessionStorage.removeItem(TRIP_SEARCH_KEY);
}
