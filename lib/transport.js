export function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDuration(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function formatPrice(value) {
  return `Rs ${Number(value || 0).toLocaleString("en-IN")}`;
}

export function generateDistanceBasedRoutes(distanceKm) {
  const routes = [];

  if (distanceKm > 250) {
    routes.push({
      segments: [{ mode: "flight", duration: formatDuration((distanceKm / 800) * 3600 + 5400), price: Math.round(distanceKm * 5 + 2000) }],
      totalDuration: formatDuration((distanceKm / 800) * 3600 + 7200),
      totalPrice: Math.round(distanceKm * 5 + 2000),
      tags: ["Fastest", "Airport transfer extra"],
      bestFor: "Time",
    });
  }

  routes.push({
    segments: [{ mode: "train", duration: formatDuration((distanceKm / 80) * 3600), price: Math.round(distanceKm * 1.5) }],
    totalDuration: formatDuration((distanceKm / 80) * 3600),
    totalPrice: Math.round(distanceKm * 1.5),
    tags: ["Comfortable", "Station to station"],
    bestFor: distanceKm > 200 && distanceKm < 800 ? "Value" : null,
  });

  routes.push({
    segments: [{ mode: "bus", duration: formatDuration((distanceKm / 60) * 3600), price: Math.round(distanceKm * 2) }],
    totalDuration: formatDuration((distanceKm / 60) * 3600),
    totalPrice: Math.round(distanceKm * 2),
    tags: ["Budget", "Direct"],
    bestFor: "Budget",
  });

  if (distanceKm < 800) {
    routes.push({
      segments: [{ mode: "car", duration: formatDuration((distanceKm / 70) * 3600), price: Math.round(distanceKm * 8) }],
      totalDuration: formatDuration((distanceKm / 70) * 3600),
      totalPrice: Math.round(distanceKm * 8),
      tags: ["Flexible", "Private"],
      bestFor: distanceKm < 300 ? "Comfort" : null,
    });
  }

  return routes;
}
