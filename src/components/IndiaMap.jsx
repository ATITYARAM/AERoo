import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

export default function IndiaMap() {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);

  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;

    const indiaBounds = [[68.0, 6.0], [97.5, 37.5]];
    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://tiles.openfreemap.org/styles/positron',
      bounds: indiaBounds,
      fitBoundsOptions: { padding: 18, pitch: 58, bearing: -8, duration: 0 },
      maxBounds: [[65, 3], [100, 40]],
      minZoom: 3.1,
      maxZoom: 7,
      pitch: 58,
      bearing: -8,
      antialias: true,
      attributionControl: false,
      dragRotate: false,
      touchPitch: false,
      cooperativeGestures: true,
    });
    mapRef.current = map;

    map.on('load', () => {
      map.resize();
      map.fitBounds(indiaBounds, { padding: 18, pitch: 58, bearing: -8, duration: 0 });
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  return <div className="india-map-fullscreen">
    <div ref={mapContainer} className="india-map-canvas" />
  </div>;
}
