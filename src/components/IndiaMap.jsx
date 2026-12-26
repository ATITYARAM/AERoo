import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

const AVAILABLE_LOCATIONS = [
  { code: 'DEL', name: 'New Delhi', region: 'North India', coordinates: [77.2090, 28.6139], available: true },
  { code: 'MAA', name: 'Chennai', region: 'South India', coordinates: [80.2707, 13.0827], available: true },
  { code: 'CCU', name: 'Kolkata', region: 'East India', coordinates: [88.3639, 22.5726], available: true },
];

export default function IndiaMap({ onBook }) {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);
  const [activeCity, setActiveCity] = useState('DEL');
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://tiles.openfreemap.org/styles/dark',
      center: [81.2, 22.4],
      zoom: 3.65,
      pitch: 48,
      bearing: -8,
      antialias: true,
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');

    map.on('load', () => {
      setMapReady(true);
      map.addSource('aero-route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: AVAILABLE_LOCATIONS.map(city => city.coordinates) },
          properties: {},
        },
      });
      map.addLayer({
        id: 'aero-route-glow', type: 'line', source: 'aero-route',
        paint: { 'line-color': '#4f9cff', 'line-width': 5, 'line-opacity': 0.18, 'line-blur': 3 },
      });
      map.addLayer({
        id: 'aero-route-line', type: 'line', source: 'aero-route',
        paint: { 'line-color': '#75c8ff', 'line-width': 1.8, 'line-dasharray': [2, 2], 'line-opacity': 0.9 },
      });

      AVAILABLE_LOCATIONS.forEach(city => {
        const el = document.createElement('button');
        el.className = 'city-marker';
        el.type = 'button';
        el.setAttribute('aria-label', city.name + ' airport');
        el.innerHTML = '<span class="marker-pulse"></span><span class="marker-core"></span><span class="marker-label"><b>' + city.code + '</b><small>' + city.name + '</small></span>';
        el.addEventListener('click', () => {
          setActiveCity(city.code);
          map.flyTo({ center: city.coordinates, zoom: 6.4, pitch: 55, bearing: -12, duration: 1700, essential: true });
        });
        new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(city.coordinates).addTo(map);
      });
    });
    return () => { map.remove(); mapRef.current = null; };
  }, []);

  const focusCity = city => {
    setActiveCity(city.code);
    mapRef.current?.flyTo({ center: city.coordinates, zoom: 6.4, pitch: 55, bearing: -12, duration: 1700, essential: true });
  };
  const resetView = () => {
    setActiveCity('');
    mapRef.current?.flyTo({ center: [81.2, 22.4], zoom: 3.65, pitch: 48, bearing: -8, duration: 1500 });
  };

  return <section className="india-map-screen">
    <div className="map-heading">
      <div><div className="eyebrow">AERO NETWORK / INDIA</div><h1>Explore destinations.</h1><p>Available airport locations across India.</p></div>
      <div className="map-live"><span></span> LIVE NETWORK <b>03 LOCATIONS</b></div>
    </div>
    <div className="map-stage">
      <div ref={mapContainer} className="india-map-canvas" />
      {!mapReady && <div className="map-loading">INITIALIZING INDIA MAP<span>Loading terrain and airport data…</span></div>}
      <div className="map-hud map-hud-top"><span>INDIA / 3D VIEW</span><span>LAT 20.59° N&nbsp;&nbsp; LONG 78.96° E</span></div>
      <div className="map-hud map-hud-bottom"><span><i className="map-legend-dot"/> AIRPORT LOCATION</span><span><i className="map-legend-line"/> CONNECTED ROUTE</span></div>
      <button className="map-reset" onClick={resetView}>RESET INDIA VIEW</button>
    </div>
    <div className="map-destination-row">
      {AVAILABLE_LOCATIONS.map(city => <button key={city.code} className={'destination-chip ' + (activeCity===city.code?'selected':'')} onClick={()=>focusCity(city)}>
        <span className="destination-code">{city.code}</span><span className="destination-copy"><b>{city.name}</b><small>{city.region} · Airport available</small></span><span className="destination-status"></span>
      </button>)}
    </div>
    <div className="map-footer-row"><span>SELECT A CITY TO ZOOM INTO ITS AIRPORT REGION</span><button className="primary-button" onClick={onBook}>Book a flight <span>→</span></button></div>
  </section>;
}
