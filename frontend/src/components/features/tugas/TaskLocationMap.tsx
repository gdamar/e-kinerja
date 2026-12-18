import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import type { LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { targetMarkerIcon } from '@/lib/leaflet';

interface TaskLocationMapProps {
  latitude: number;
  longitude: number;
  hasCoords: boolean;
  disabled: boolean;
  query: string;
  onLocationSelect: (latitude: number, longitude: number) => void;
}

function MapController({ center }: { center: LatLngExpression }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, 16, { duration: 1 });
  }, [center, map]);
  return null;
}

function MapClickHandler({
  onLocationSelect,
}: {
  onLocationSelect: (latitude: number, longitude: number) => void;
}) {
  useMapEvents({
    click(event) {
      onLocationSelect(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

export function TaskLocationMap({
  latitude,
  longitude,
  hasCoords,
  disabled,
  query,
  onLocationSelect,
}: TaskLocationMapProps) {
  const center: LatLngExpression = useMemo(
    () => [latitude, longitude],
    [latitude, longitude]
  );

  return (
    <div className="rounded-b-lg overflow-hidden">
      <div className="h-[220px] w-full relative">
        <MapContainer
          center={center}
          zoom={hasCoords ? 16 : 13}
          scrollWheelZoom={false}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {hasCoords && (
            <>
              <Marker
                position={center}
                icon={targetMarkerIcon}
                title="Titik lokasi tugas; seret untuk memindahkan"
                draggable={!disabled}
                eventHandlers={{
                  dragend: (event) => {
                    const position = event.target.getLatLng();
                    onLocationSelect(position.lat, position.lng);
                  },
                }}
              >
                <Popup>
                  <div className="text-xs p-1">
                    <p className="font-semibold text-primary">Titik Lokasi Tugas</p>
                    <p className="mt-0.5">{query || 'Lokasi terpilih'}</p>
                    <p className="text-foreground mt-1 font-mono">
                      {latitude.toFixed(6)}, {longitude.toFixed(6)}
                    </p>
                  </div>
                </Popup>
              </Marker>
              <MapController center={center} />
            </>
          )}
          <MapClickHandler onLocationSelect={onLocationSelect} />
        </MapContainer>
      </div>
      <div className="p-2.5 bg-muted/40 border-t text-xs text-foreground">
        Peta dapat diklik atau marker dapat digeser untuk memilih titik.
      </div>
    </div>
  );
}
