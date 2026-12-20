// Edge runtime for faster response
export const runtime = 'edge';

const GEOAPIFY_API_KEY = process.env.GEOCODING;

const CATEGORY_MAP = {
  tourism: [{ key: 'tourism', value: 'attraction' }, { key: 'tourism', value: 'museum' }, { key: 'tourism', value: 'viewpoint' }],
  'catering.restaurant': [{ key: 'amenity', value: 'restaurant' }],
  'catering.cafe': [{ key: 'amenity', value: 'cafe' }],
  'accommodation.hotel': [{ key: 'tourism', value: 'hotel' }],
  entertainment: [{ key: 'leisure', value: 'park' }, { key: 'amenity', value: 'cinema' }, { key: 'tourism', value: 'theme_park' }],
};

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (v) => (v * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function overpassToFeature(el, originLat, originLon, category) {
  const lat = el.lat ?? el.center?.lat;
  const lon = el.lon ?? el.center?.lon;
  if (lat == null || lon == null) return null;
  const tags = el.tags || {};
  const name = tags.name || tags['name:en'];
  const address = [tags['addr:street'], tags['addr:city']].filter(Boolean).join(', ');
  return {
    type: 'Feature',
    properties: {
      place_id: `osm-${el.type}-${el.id}`,
      name,
      formatted: [name, address].filter(Boolean).join(', '),
      address_line1: name,
      address_line2: address || tags['addr:full'] || '',
      categories: [category],
      distance: Math.round(haversine(originLat, originLon, lat, lon)),
      datasource: {
        raw: {
          website: tags.website || tags['contact:website'],
          phone: tags.phone || tags['contact:phone'],
          opening_hours: tags.opening_hours,
        },
      },
    },
    geometry: { type: 'Point', coordinates: [lon, lat] },
  };
}

async function fetchOverpass(category, lat, lon, radius, limit) {
  const mappings = CATEGORY_MAP[category] || [{ key: 'tourism', value: 'attraction' }];
  const blocks = mappings
    .map(
      (m) => `node["${m.key}"="${m.value}"](around:${radius},${lat},${lon});
way["${m.key}"="${m.value}"](around:${radius},${lat},${lon});
relation["${m.key}"="${m.value}"](around:${radius},${lat},${lon});`
    )
    .join('\n');
  const query = `[out:json][timeout:20];
(
${blocks}
);
out center ${Math.max(10, Number(limit) || 10)};`;
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
    body: `data=${encodeURIComponent(query)}`,
  });
  if (!res.ok) throw new Error(`Overpass API error: ${res.status}`);
  const data = await res.json();
  const features = (data.elements || [])
    .map((el) => overpassToFeature(el, lat, lon, category))
    .filter((f) => f && f.properties.name)
    .sort((a, b) => (a.properties.distance || 0) - (b.properties.distance || 0))
    .slice(0, Number(limit) || 10);
  return { type: 'FeatureCollection', features };
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const categories = searchParams.get('categories');
  const filter = searchParams.get('filter');
  const bias = searchParams.get('bias');
  const limit = searchParams.get('limit') || '20';
  const name = searchParams.get('name');
  const conditions = searchParams.get('conditions');

  if (!categories && !name) {
    return Response.json({ error: 'Missing required parameter: categories or name' }, { status: 400 });
  }

  try {
    if (GEOAPIFY_API_KEY) {
      let url = `https://api.geoapify.com/v2/places?apiKey=${GEOAPIFY_API_KEY}&limit=${limit}`;
      if (categories) url += `&categories=${encodeURIComponent(categories)}`;
      if (filter) url += `&filter=${encodeURIComponent(filter)}`;
      if (bias) url += `&bias=${encodeURIComponent(bias)}`;
      if (name) url += `&name=${encodeURIComponent(name)}`;
      if (conditions) url += `&conditions=${encodeURIComponent(conditions)}`;

      const response = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`Geoapify API error: ${response.status}`);
      const data = await response.json();
      return Response.json(data, { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' } });
    }

    // Fallback: Overpass (no key) for circle filter searches used by the app.
    const circleMatch = (filter || '').match(/^circle:([^,]+),([^,]+),([^,]+)$/);
    if (!circleMatch) {
      return Response.json({ type: 'FeatureCollection', features: [], note: 'No-key places fallback supports circle filter only.' });
    }
    const lon = Number(circleMatch[1]);
    const lat = Number(circleMatch[2]);
    const radius = Number(circleMatch[3]);
    const category = (categories || 'tourism').split(',')[0].trim();
    const data = await fetchOverpass(category, lat, lon, radius, limit);
    return Response.json(data, { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' } });
  } catch (error) {
    console.error('Places API error:', error);
    return Response.json({ error: 'Failed to fetch places', details: error.message }, { status: 500 });
  }
}
