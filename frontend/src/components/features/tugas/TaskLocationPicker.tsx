import { lazy, Suspense, useState, useEffect, useMemo } from 'react';
import { Map, MapPin, Navigation } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Autocomplete, type AutocompleteOption } from '@/components/ui/autocomplete';
import { reverseGeocode } from '@/lib/geocoding';

const TaskLocationMap = lazy(() =>
  import('./TaskLocationMap').then((module) => ({
    default: module.TaskLocationMap,
  }))
);

interface NominatimSearchResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export interface TaskLocationPickerProps {
  value: string;
  latitude?: number | null;
  longitude?: number | null;
  onChange: (location: { alamat: string; latitude: number; longitude: number }) => void;
  error?: string;
  disabled?: boolean;
  deferMap?: boolean;
}

export function TaskLocationPicker({
  value,
  latitude,
  longitude,
  onChange,
  error,
  disabled = false,
  deferMap = false,
}: TaskLocationPickerProps) {
  const [query, setQuery] = useState(value || '');
  const [suggestions, setSuggestions] = useState<NominatimSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [shouldSearch, setShouldSearch] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(!deferMap);

  // Default coordinate (Jakarta center if not set)
  const currentLat = latitude ?? -6.2;
  const currentLng = longitude ?? 106.8;
  const hasCoords = latitude !== undefined && latitude !== null && longitude !== undefined && longitude !== null;

  // Keep query input in sync when value changes externally (e.g. form reset)
  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      setQuery(value || '');
      setShouldSearch(false);
    });
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  // Search only after the user edits the address, not when loading a saved value.
  useEffect(() => {
    if (deferMap && !shouldSearch) {
      const frameId = requestAnimationFrame(() => {
        setSuggestions([]);
        setIsSearching(false);
      });
      return () => cancelAnimationFrame(frameId);
    }

    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 3) {
      const frameId = requestAnimationFrame(() => {
        setSuggestions([]);
        setIsSearching(false);
      });
      return () => cancelAnimationFrame(frameId);
    }

    const controller = new AbortController();
    const frameId = requestAnimationFrame(() => {
      setIsSearching(true);
    });

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            trimmed
          )}&countrycodes=id&limit=6&addressdetails=1`,
          {
            signal: controller.signal,
            headers: {
              'Accept-Language': 'id',
            },
          }
        );
        if (res.ok) {
          const data: NominatimSearchResult[] = await res.json();
          setSuggestions(data);
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
        console.error('Nominatim search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 400);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, shouldSearch, deferMap]);

  const handleSelectSuggestion = (item: NominatimSearchResult) => {
    const lat = parseFloat(item.lat);
    const lon = parseFloat(item.lon);
    setShouldSearch(false);
    setQuery(item.display_name);
    onChange({
      alamat: item.display_name,
      latitude: lat,
      longitude: lon,
    });
  };

  const suggestionOptions: AutocompleteOption<NominatimSearchResult>[] = useMemo(
    () =>
      suggestions.map((item) => ({
        value: String(item.place_id),
        label: item.display_name,
        data: item,
      })),
    [suggestions]
  );

  // Reverse geocode when clicking on map
  const handleMapClick = async (lat: number, lng: number) => {
    if (disabled) return;
    setShouldSearch(false);
    try {
      const displayName = await reverseGeocode(lat, lng);
      const address = displayName || `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      setQuery(address);
      onChange({
        alamat: address,
        latitude: lat,
        longitude: lng,
      });
      return;
    } catch (err) {
      console.error('Reverse geocode error:', err);
    }

    // Fallback if geocoding fails
    const fallbackText = query || `Titik Lokasi (${lat.toFixed(6)}, ${lng.toFixed(6)})`;
    onChange({
      alamat: fallbackText,
      latitude: lat,
      longitude: lng,
    });
  };

  // Use device current GPS
  const handleGetMyGPS = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          handleMapClick(pos.coords.latitude, pos.coords.longitude);
        },
        (err) => {
          console.warn('Geolocation error:', err);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-foreground">
          Alamat & Lokasi Penugasan (Geotag)
        </label>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 text-xs text-primary"
          onClick={handleGetMyGPS}
          disabled={disabled}
        >
          <Navigation className="h-3 w-3 mr-1" />
          Gunakan Lokasi Saat Ini
        </Button>
      </div>

      {/* Search Input with Autocomplete Dropdown */}
      <Autocomplete<NominatimSearchResult>
        id="alamat"
        value={query}
        onValueChange={(nextQuery) => {
          setQuery(nextQuery);
          setShouldSearch(true);
        }}
        options={suggestionOptions}
        shouldFilter={false}
        isLoading={isSearching}
        placeholder="Ketik alamat atau cari tempat (misal: Jl. Sudirman)..."
        error={error}
        disabled={disabled}
        itemClassName="flex items-start gap-2 px-3 py-2 text-xs"
        onSelect={(option) => {
          if (option.data) {
            handleSelectSuggestion(option.data);
          }
        }}
        renderOption={(option) => (
          <>
            <MapPin className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
            <span className="line-clamp-2 leading-relaxed">{option.label}</span>
          </>
        )}
      />

      {/* Coordinate & Map Helper */}
      <div className="rounded-lg border bg-muted/20 relative z-10">
        {deferMap && (
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start rounded-b-none bg-background"
            onClick={() => setIsMapOpen((open) => !open)}
            disabled={disabled}
          >
            <Map className="h-4 w-4 mr-2" />
            {isMapOpen ? 'Sembunyikan peta' : 'Tampilkan peta untuk memilih titik'}
          </Button>
        )}

        <div id="task-location-map" hidden={!isMapOpen}>
          {isMapOpen && (
            <Suspense
              fallback={
                <div className="h-[220px] flex items-center justify-center bg-muted text-sm text-foreground">
                  Memuat peta lokasi...
                </div>
              }
            >
              <TaskLocationMap
                latitude={currentLat}
                longitude={currentLng}
                hasCoords={hasCoords}
                disabled={disabled}
                query={query}
                onLocationSelect={handleMapClick}
              />
            </Suspense>
          )}
        </div>

        {deferMap ? (
          <div className="p-2.5 bg-muted/40 border-t flex items-center gap-1.5 text-xs text-foreground">
            <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
            {hasCoords ? (
              <span className="font-mono truncate">
                Koordinat: {currentLat.toFixed(6)}, {currentLng.toFixed(6)}
              </span>
            ) : (
              <span>Cari alamat atau tampilkan peta untuk menentukan titik tugas</span>
            )}
          </div>
        ) : (
          <div className="p-2.5 bg-muted/40 border-t flex items-center justify-between text-xs text-foreground">
            <div className="flex items-center gap-1.5 truncate">
              <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
              {hasCoords ? (
                <span className="font-mono truncate">
                  Koordinat: {currentLat.toFixed(6)}, {currentLng.toFixed(6)}
                </span>
              ) : (
                <span>Klik pada peta atau cari alamat untuk menentukan titik tugas</span>
              )}
            </div>
            <span className="text-[11px] shrink-0 text-foreground italic">
              *Bisa diklik/geser langsung di peta
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
