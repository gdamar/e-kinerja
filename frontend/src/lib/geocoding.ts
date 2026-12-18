interface NominatimReverseResponse {
  display_name?: string;
}

export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<string | null> {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
  );
  if (!response.ok) {
    throw new Error('Geocoding failed');
  }
  const data: NominatimReverseResponse = await response.json();
  return data.display_name ?? null;
}
