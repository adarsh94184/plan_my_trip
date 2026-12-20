// Edge runtime for faster response
export const runtime = 'edge';

const GEOAPIFY_API_KEY = process.env.GEOCODING;

export async function POST(request) {
  try {
    const body = await request.json();
    const { waypoints, mode = 'drive', units = 'metric', details = [] } = body;

    if (!waypoints || !Array.isArray(waypoints) || waypoints.length < 2) {
      return Response.json({ error: 'At least 2 waypoints required' }, { status: 400 });
    }

    if (GEOAPIFY_API_KEY) {
      const waypointsStr = waypoints.map((w) => `${w.lat},${w.lon}`).join('|');
      let url = `https://api.geoapify.com/v1/routing?waypoints=${waypointsStr}&mode=${mode}&apiKey=${GEOAPIFY_API_KEY}`;
      if (details.length > 0) url += `&details=${details.join(',')}`;

      const response = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Geoapify API error: ${response.status} - ${errorText}`);
      }
      const data = await response.json();
      return Response.json(
        { ...data, units, formatted: formatRouteData(data, units) },
        { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' } }
      );
    }

    // Fallback: OSRM (no key, driving profile).
    const coords = waypoints.map((w) => `${w.lon},${w.lat}`).join(';');
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=false&steps=true`;
    const res = await fetch(osrmUrl, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`OSRM API error: ${res.status} - ${errorText}`);
    }
    const data = await res.json();
    const route = data.routes?.[0];
    if (!route) return Response.json({ error: 'No route found' }, { status: 404 });

    const formatted = {
      distance: formatDistance(route.distance, units),
      duration: formatTime(route.duration),
      distanceRaw: route.distance,
      durationRaw: route.duration,
      legs: (route.legs || []).map((leg) => ({
        distance: formatDistance(leg.distance, units),
        duration: formatTime(leg.duration),
        steps: (leg.steps || []).map((step) => ({
          instruction: step.maneuver?.type ? `${step.maneuver.type}${step.name ? ` on ${step.name}` : ''}` : 'Continue',
          distance: formatDistance(step.distance, units),
          duration: formatTime(step.duration),
          type: step.maneuver?.type,
          distanceRaw: step.distance,
          durationRaw: step.duration,
        })),
      })),
    };

    return Response.json(
      { provider: 'osrm', units, formatted, routes: data.routes },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' } }
    );
  } catch (error) {
    console.error('Routing API error:', error);
    return Response.json({ error: 'Failed to calculate route', details: error.message }, { status: 500 });
  }
}

function formatRouteData(data, units) {
  if (!data.features || data.features.length === 0) return null;
  const route = data.features[0];
  const props = route.properties;
  return {
    distance: formatDistance(props.distance, units),
    duration: formatTime(props.time),
    distanceRaw: props.distance,
    durationRaw: props.time,
    legs: props.legs?.map((leg) => ({
      distance: formatDistance(leg.distance, units),
      duration: formatTime(leg.time),
      steps: leg.steps?.map((step) => ({
        instruction: step.instruction?.text || 'Continue',
        distance: formatDistance(step.distance, units),
        duration: formatTime(step.time),
        type: step.type,
        distanceRaw: step.distance,
        durationRaw: step.time,
      })) || [],
    })) || [],
  };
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
