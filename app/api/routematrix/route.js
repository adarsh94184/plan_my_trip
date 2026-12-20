// Edge runtime for faster response
export const runtime = 'edge';

const GEOAPIFY_API_KEY = process.env.GEOCODING;

export async function POST(request) {
  try {
    const body = await request.json();
    const { sources, targets, mode = 'drive', units = 'metric' } = body;

    if (!sources || !Array.isArray(sources) || sources.length === 0) {
      return Response.json({ error: 'Missing or invalid sources array' }, { status: 400 });
    }
    if (!targets || !Array.isArray(targets) || targets.length === 0) {
      return Response.json({ error: 'Missing or invalid targets array' }, { status: 400 });
    }

    if (GEOAPIFY_API_KEY) {
      const url = `https://api.geoapify.com/v1/routematrix?apiKey=${GEOAPIFY_API_KEY}`;
      const requestBody = {
        mode,
        sources: sources.map((s) => ({ location: [s.lon, s.lat] })),
        targets: targets.map((t) => ({ location: [t.lon, t.lat] })),
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Geoapify API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      return Response.json(
        { ...data, units, formatted: formatMatrixResults(data, units) },
        { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' } }
      );
    }

    // Fallback: OSRM table (driving only, no key). For non-drive modes we approximate with drive.
    const all = [...sources, ...targets];
    const coords = all.map((p) => `${p.lon},${p.lat}`).join(';');
    const sourceIdx = sources.map((_, i) => i).join(';');
    const destIdx = targets.map((_, i) => sources.length + i).join(';');
    const osrmUrl = `https://router.project-osrm.org/table/v1/driving/${coords}?sources=${sourceIdx}&destinations=${destIdx}&annotations=duration,distance`;

    const res = await fetch(osrmUrl, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`OSRM API error: ${res.status} - ${errorText}`);
    }
    const data = await res.json();
    const durations = data.durations || [];
    const distances = data.distances || [];

    const sourcesToTargets = sources.map((_, si) =>
      targets.map((_, ti) => ({
        distance: distances?.[si]?.[ti] ?? null,
        time: durations?.[si]?.[ti] ?? null,
      }))
    );

    const result = { sources_to_targets: sourcesToTargets, units, provider: 'osrm' };
    return Response.json(
      { ...result, formatted: formatMatrixResults(result, units) },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' } }
    );
  } catch (error) {
    console.error('Route Matrix API error:', error);
    return Response.json({ error: 'Failed to calculate route matrix', details: error.message }, { status: 500 });
  }
}

function formatMatrixResults(data, units) {
  if (!data.sources_to_targets) return null;
  return data.sources_to_targets.map((row, sourceIdx) =>
    row.map((cell, targetIdx) => ({
      sourceIndex: sourceIdx,
      targetIndex: targetIdx,
      distance: formatDistance(cell.distance, units),
      time: formatTime(cell.time),
      distanceRaw: cell.distance,
      timeRaw: cell.time,
    }))
  );
}

function formatDistance(meters, units) {
  if (!meters && meters !== 0) return 'N/A';
  if (units === 'imperial') {
    const miles = meters * 0.000621371;
    return miles < 0.1 ? `${Math.round(meters * 3.28084)} ft` : `${miles.toFixed(1)} mi`;
  }
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}

function formatTime(seconds) {
  if (!seconds && seconds !== 0) return 'N/A';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
