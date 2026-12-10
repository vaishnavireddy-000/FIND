import { useEffect, useRef } from 'react';
import L from 'leaflet';

export interface MapMarkerPoint {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  kind?: 'lost' | 'found' | 'handover';
}

interface LeafletMapProps {
  centerLat?: number;
  centerLng?: number;
  zoom?: number;
  markers?: MapMarkerPoint[];
  interactivePick?: boolean;
  onPickLocation?: (lat: number, lng: number) => void;
  heightClass?: string;
}

export function LeafletMap({
  centerLat = 47.6205,
  centerLng = -122.3209,
  zoom = 12,
  markers = [],
  interactivePick = false,
  onPickLocation,
  heightClass = 'h-64',
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onPickRef = useRef(onPickLocation);
  onPickRef.current = onPickLocation;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [centerLat, centerLng],
      zoom,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    if (interactivePick) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        onPickRef.current?.(
          Number(e.latlng.lat.toFixed(5)),
          Number(e.latlng.lng.toFixed(5))
        );
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [interactivePick]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    markers.forEach((pt) => {
      const color =
        pt.kind === 'handover'
          ? '#16A34A'
          : pt.kind === 'found'
            ? '#D4AF6A'
            : '#141418';
      const circle = L.circleMarker([pt.latitude, pt.longitude], {
        radius: 9,
        color: '#FAF8F5',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.92,
      });
      circle.bindPopup(pt.label);
      circle.addTo(group);
    });

    if (markers.length > 0) {
      map.setView([markers[0].latitude, markers[0].longitude], zoom);
    } else {
      map.setView([centerLat, centerLng], zoom);
    }
  }, [centerLat, centerLng, zoom, markers]);

  return (
    <div className="rounded-xl overflow-hidden border border-[#E7E2D8] dark:border-[#272522] bg-[#F4F1EA] dark:bg-[#141418]">
      <div
        ref={containerRef}
        className={`w-full ${heightClass}`}
        data-testid="openstreetmap-canvas"
      />
      {interactivePick && (
        <div className="px-3 py-2 text-xs text-stone-600 dark:text-stone-300 bg-[#FAF8F5] dark:bg-[#121216] border-t border-[#E7E2D8] dark:border-[#272522]">
          Click anywhere on the OpenStreetMap canvas to set approximate GPS coordinates (private exact addresses are never published).
        </div>
      )}
    </div>
  );
}
