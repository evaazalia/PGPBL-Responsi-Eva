export type Coords = { latitude: number; longitude: number };

/** Jarak dua titik di permukaan bumi (rumus Haversine), hasil dalam meter. */
export function haversine(a: Coords, b: Coords) {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(m: number) {
  if (m < 50) return '< 50 m';
  if (m < 1000) return `${Math.round(m / 10) * 10} m`;
  return `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`;
}

// Pusat peta bawaan: Yogyakarta
export const DEFAULT_CENTER: Coords = { latitude: -7.7956, longitude: 110.3695 };
