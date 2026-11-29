import { LocationData } from '../types';

// Haversine formula for distance between 2 coordinates on Earth in kilometers
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) *
      Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return Math.round(d * 10) / 10;
}

function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}

// Default benchmark locations in Andhra Pradesh
export const AP_REFERENCE_HUBS = [
  { name: 'Vijayawada', lat: 16.5062, lng: 80.648, district: 'NTR' },
  { name: 'Guntur', lat: 16.3067, lng: 80.4365, district: 'Guntur' },
  { name: 'Mylavaram', lat: 16.7628, lng: 80.6385, district: 'NTR' },
  { name: 'Eluru', lat: 16.7107, lng: 81.0952, district: 'Eluru' },
  { name: 'Mangalagiri', lat: 16.43, lng: 80.56, district: 'Guntur' },
  { name: 'Tenali', lat: 16.243, lng: 80.64, district: 'Guntur' },
  { name: 'Nuzvid', lat: 16.7865, lng: 80.8466, district: 'Eluru' },
];

export const DEFAULT_USER_LOCATION: LocationData = {
  lat: 16.5062,
  lng: 80.648,
  village: 'Vijayawada Rural',
  district: 'NTR',
};

// Get current user coordinates via Geolocation API
export function getCurrentPositionAsync(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission was denied. Please allow location access or choose your village manually.'));
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          reject(new Error('GPS position is currently unavailable. Please select a nearby hub.'));
        } else {
          reject(new Error('Location request timed out. Please try again or pick a village manually.'));
        }
      },
      { timeout: 10000, enableHighAccuracy: true, maximumAge: 60000 }
    );
  });
}

// Find nearest reference hub for offline fallback
export function findNearestHub(lat: number, lng: number) {
  let nearest = AP_REFERENCE_HUBS[0];
  let minDist = Infinity;
  for (const hub of AP_REFERENCE_HUBS) {
    const d = calculateDistanceKm(lat, lng, hub.lat, hub.lng);
    if (d < minDist) {
      minDist = d;
      nearest = hub;
    }
  }
  return { ...nearest, distanceKm: minDist };
}

// Detect GPS location and resolve village + district via server reverse geocoding
export async function detectCurrentLocationWithAddress(): Promise<LocationData> {
  const pos = await getCurrentPositionAsync();

  try {
    const res = await fetch(`/api/reverse-geocode?lat=${pos.lat}&lng=${pos.lng}`);
    if (res.ok) {
      const data = await res.json();
      return {
        lat: pos.lat,
        lng: pos.lng,
        village: data.village || 'Current Location',
        district: data.district || 'Detected Area',
        pincode: data.pincode,
      };
    }
  } catch {
    // Offline or network failure — fall back to nearest AP hub naming if within 100km
  }

  const nearest = findNearestHub(pos.lat, pos.lng);
  return {
    lat: pos.lat,
    lng: pos.lng,
    village: nearest.distanceKm < 100 ? `Near ${nearest.name}` : `GPS (${pos.lat.toFixed(3)}, ${pos.lng.toFixed(3)})`,
    district: nearest.distanceKm < 100 ? nearest.district : 'Current Location',
  };
}

// Search village / town / pincode via server geocoding
export async function searchLocations(query: string): Promise<LocationData[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  try {
    const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.results)) {
        return data.results.map((r: any) => ({
          lat: r.lat,
          lng: r.lng,
          village: r.village,
          district: r.district,
          pincode: r.pincode,
        }));
      }
    }
  } catch {
    // Offline fallback to matching local AP hubs
  }

  const lower = trimmed.toLowerCase();
  return AP_REFERENCE_HUBS.filter(
    (h) => h.name.toLowerCase().includes(lower) || h.district.toLowerCase().includes(lower)
  ).map((h) => ({
    lat: h.lat,
    lng: h.lng,
    village: h.name,
    district: h.district,
  }));
}
