/**
 * Geocoding API
 *
 * Uses Geoapify when GEOCODING is configured.
 * Falls back to Photon/Nominatim (no key) for basic geocoding.
 */

export const runtime = "edge";

const GEOAPIFY_API_KEY = process.env.GEOCODING;
const GEOAPIFY_BASE_URL = "https://api.geoapify.com/v1/geocode";
const NOMINATIM_HEADERS = { "User-Agent": "TripWise/1.0 (local travel planner)" };

function toFeatureCollection(features) {
  return { type: "FeatureCollection", features };
}

function fromNominatim(item) {
  const lat = Number(item.lat);
  const lon = Number(item.lon);
  const name = item.name || (item.display_name ? item.display_name.split(",")[0] : "Location");
  return {
    type: "Feature",
    properties: {
      formatted: item.display_name || name,
      name,
      lat,
      lon,
      city: item.address?.city || item.address?.town || item.address?.village || item.address?.state_district,
      state: item.address?.state,
      country: item.address?.country,
    },
    geometry: { type: "Point", coordinates: [lon, lat] },
  };
}

function fromPhoton(feature) {
  const p = feature.properties || {};
  const coords = feature.geometry?.coordinates || [p.lon, p.lat];
  const lon = Number(coords[0]);
  const lat = Number(coords[1]);
  const parts = [p.name, p.city, p.state, p.country].filter(Boolean);
  return {
    type: "Feature",
    properties: {
      formatted: parts.join(", ") || p.name || "Location",
      name: p.name || p.city || "Location",
      lat,
      lon,
      city: p.city,
      state: p.state,
      country: p.country,
    },
    geometry: { type: "Point", coordinates: [lon, lat] },
  };
}

async function fetchJson(url, headers = {}) {
  const response = await fetch(url, { headers: { Accept: "application/json", ...headers }, next: { revalidate: 3600 } });
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json();
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");
  const type = searchParams.get("type") || "search";
  const lat = searchParams.get("lat");
  const lon = searchParams.get("lon");
  const limit = searchParams.get("limit") || "5";

  try {
    if (GEOAPIFY_API_KEY) {
      let url;
      if (type === "reverse" && lat && lon) {
        url = `${GEOAPIFY_BASE_URL}/reverse?lat=${lat}&lon=${lon}&apiKey=${GEOAPIFY_API_KEY}`;
      } else if (type === "autocomplete" && query) {
        url = `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(query)}&limit=${limit}&apiKey=${GEOAPIFY_API_KEY}`;
      } else if (query) {
        url = `${GEOAPIFY_BASE_URL}/search?text=${encodeURIComponent(query)}&limit=${limit}&apiKey=${GEOAPIFY_API_KEY}`;
      } else {
        return Response.json({ error: "Missing required parameters: q (query) or lat/lon for reverse" }, { status: 400 });
      }

      const data = await fetchJson(url);
      return Response.json(data, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
    }

    if (type === "reverse" && lat && lon) {
      const url = `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&format=jsonv2&addressdetails=1`;
      const data = await fetchJson(url, NOMINATIM_HEADERS);
      return Response.json(toFeatureCollection(data ? [fromNominatim(data)] : []), {
        headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
      });
    }

    if (query) {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=${encodeURIComponent(limit)}`;
      const data = await fetchJson(url);
      const features = (data.features || []).map(fromPhoton);
      return Response.json(toFeatureCollection(features), {
        headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
      });
    }

    return Response.json({ error: "Missing required parameters: q (query) or lat/lon for reverse" }, { status: 400 });
  } catch (error) {
    console.error("Geocode error:", error);
    return Response.json({ error: "Failed to geocode", details: error.message }, { status: 500 });
  }
}
