import { useEffect, useRef, useState } from 'react';
import { CITY_COORDINATES } from './map/data/cityCoordinates';
import { Plane, ArrowRight, CalendarDays, ChevronDown, ChevronUp, Clock3, Users } from 'lucide-react';


const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() || '';
let googleMapsLoaderPromise;

function loadGoogleMaps(apiKey) {
  if (window.google?.maps?.Map) return Promise.resolve(window.google.maps);
  if (googleMapsLoaderPromise) return googleMapsLoaderPromise;

  googleMapsLoaderPromise = new Promise((resolve, reject) => {
    const callbackName = '__aeroGoogleMapsLoaded';
    const script = document.createElement('script');
    script.id = 'aero-google-maps-script';
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&loading=async&callback=${callbackName}`;

    window[callbackName] = () => {
      delete window[callbackName];
      resolve(window.google.maps);
    };

    script.onerror = () => {
      delete window[callbackName];
      googleMapsLoaderPromise = null;
      reject(new Error('Google Maps could not be loaded. Check the API key, Maps JavaScript API enablement, billing, and website restrictions.'));
    };

    document.head.appendChild(script);
  });

  return googleMapsLoaderPromise;
}

export default function IndiaMap({ boardingCode = 'MAA', destinationCode = 'DEL', boardingCities = [], destinationCities = [], citiesLoading = false, citiesError = '', onSelectBoarding, onSelectDestination, onSearch, upcomingFlights = [], upcomingFlightsLoading = false, upcomingFlightsError = '' }) {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);
  const [mapLoading, setMapLoading] = useState(true);
  const [mapSlow, setMapSlow] = useState(false);
  const [mapError, setMapError] = useState('');
  const [flightsPanelOpen, setFlightsPanelOpen] = useState(false);
  const boardingCity = boardingCities.find((city) => city.airport_code === boardingCode);
  const destinationCity = destinationCities.find((city) => city.airport_code === destinationCode);

  const flyToCity = (city) => {
    const map = mapRef.current;
    const coordinates = CITY_COORDINATES[city.airport_code];
    if (!map || !coordinates) return;
    map.panTo({ lat: coordinates[1], lng: coordinates[0] });
    map.setZoom(10);
  };

  useEffect(() => {
    if (!mapContainer.current) return undefined;

    let disposed = false;
    const slowTimer = window.setTimeout(() => setMapSlow(true), 8000);

    if (!GOOGLE_MAPS_API_KEY) {
      window.clearTimeout(slowTimer);
      setMapLoading(false);
      setMapError('Google Maps API key is not configured. Add VITE_GOOGLE_MAPS_API_KEY to .env.local before starting the app.');
      return () => window.clearTimeout(slowTimer);
    }

    loadGoogleMaps(GOOGLE_MAPS_API_KEY)
      .then(async (maps) => {
        if (disposed || !mapContainer.current) return;

        const { Map, RenderingType } = await maps.importLibrary('maps');
        if (disposed || !mapContainer.current) return;

        const indiaBounds = {
          north: 37.5,
          south: 6.0,
          west: 68.0,
          east: 97.5,
        };

        const map = new Map(mapContainer.current, {
          center: { lat: 22.9734, lng: 78.6569 },
          zoom: 5,
          minZoom: 3.1,
          maxZoom: 10,
          mapTypeId: maps.MapTypeId.ROADMAP,
          renderingType: RenderingType.VECTOR,
          backgroundColor: '#f3f5f7',
          isFractionalZoomEnabled: true,
          disableDefaultUI: true,
          clickableIcons: false,
          gestureHandling: 'none',
          draggable: false,
          scrollwheel: false,
          disableDoubleClickZoom: true,
          keyboardShortcuts: false,
          restriction: {
            latLngBounds: {
              north: 40,
              south: 3,
              west: 65,
              east: 100,
            },
            strictBounds: true,
          },
        });
        mapRef.current = map;

        map.fitBounds(indiaBounds, 18);

        const indiaBoundary = [[97.327114,28.261583],[97.402561,27.882536],[97.051989,27.699059],[97.133999,27.083774],[96.419366,27.264589],[95.124768,26.573572],[95.155153,26.001307],[94.603249,25.162495],[94.552658,24.675238],[94.106742,23.850741],[93.325188,24.078556],[93.286327,23.043658],[93.060294,22.703111],[93.166128,22.27846],[92.672721,22.041239],[92.146035,23.627499],[91.869928,23.624346],[91.706475,22.985264],[91.158963,23.503527],[91.46773,24.072639],[91.915093,24.130414],[92.376202,24.976693],[91.799596,25.147432],[90.872211,25.132601],[89.920693,25.26975],[89.832481,25.965082],[89.355094,26.014407],[88.563049,26.446526],[88.209789,25.768066],[88.931554,25.238692],[88.306373,24.866079],[88.084422,24.501657],[88.69994,24.233715],[88.52977,23.631142],[88.876312,22.879146],[89.031961,22.055708],[88.888766,21.690588],[88.208497,21.703172],[86.975704,21.495562],[87.033169,20.743308],[86.499351,20.151638],[85.060266,19.478579],[83.941006,18.30201],[83.189217,17.671221],[82.192792,17.016636],[82.191242,16.556664],[81.692719,16.310219],[80.791999,15.951972],[80.324896,15.899185],[80.025069,15.136415],[80.233274,13.835771],[80.286294,13.006261],[79.862547,12.056215],[79.857999,10.357275],[79.340512,10.308854],[78.885345,9.546136],[79.18972,9.216544],[78.277941,8.933047],[77.941165,8.252959],[77.539898,7.965535],[76.592979,8.899276],[76.130061,10.29963],[75.746467,11.308251],[75.396101,11.781245],[74.864816,12.741936],[74.616717,13.992583],[74.443859,14.617222],[73.534199,15.990652],[73.119909,17.92857],[72.820909,19.208234],[72.824475,20.419503],[72.630533,21.356009],[71.175273,20.757441],[70.470459,20.877331],[69.16413,22.089298],[69.644928,22.450775],[69.349597,22.84318],[68.176645,23.691965],[68.842599,24.359134],[71.04324,24.356524],[70.844699,25.215102],[70.282873,25.722229],[70.168927,26.491872],[69.514393,26.940966],[70.616496,27.989196],[71.777666,27.91318],[72.823752,28.961592],[73.450638,29.976413],[74.42138,30.979815],[74.405929,31.692639],[75.258642,32.271105],[74.451559,32.7649],[74.104294,33.441473],[73.749948,34.317699],[74.240203,34.748887],[75.757061,34.504923],[76.871722,34.653544],[77.837451,35.49401],[78.912269,34.321936],[78.811086,33.506198],[79.208892,32.994395],[79.176129,32.48378],[78.458446,32.618164],[78.738894,31.515906],[79.721367,30.882715],[81.111256,30.183481],[80.476721,29.729865],[80.088425,28.79447],[81.057203,28.416095],[81.999987,27.925479],[83.304249,27.364506],[84.675018,27.234901],[85.251779,26.726198],[86.024393,26.630985],[87.227472,26.397898],[88.060238,26.414615],[88.174804,26.810405],[88.043133,27.445819],[88.120441,27.876542],[88.730326,28.086865],[88.814248,27.299316],[88.835643,27.098966],[89.744528,26.719403],[90.373275,26.875724],[91.217513,26.808648],[92.033484,26.83831],[92.103712,27.452614],[91.696657,27.771742],[92.503119,27.896876],[93.413348,28.640629],[94.56599,29.277438],[95.404802,29.031717],[96.117679,29.452802],[96.586591,28.83098],[96.248833,28.411031],[97.327114,28.261583]];
        const indiaPath = indiaBoundary.map(([lng, lat]) => ({ lat, lng }));
        const worldRing = [
          { lat: -85, lng: -180 },
          { lat: -85, lng: 180 },
          { lat: 85, lng: 180 },
          { lat: 85, lng: -180 },
          { lat: -85, lng: -180 },
        ];

        // Preserve the existing India-only emphasis with a GeoJSON-style
        // polygon whose inner ring is the India boundary.
        map.data.add({
          geometry: new maps.Data.Polygon([
            worldRing,
            indiaPath,
          ]),
        });
        map.data.setStyle({
          fillColor: '#ffffff',
          fillOpacity: 0.75,
          strokeOpacity: 0,
          clickable: false,
          zIndex: 1,
        });

        const boundaryGlow = new maps.Polygon({
          paths: indiaPath,
          strokeColor: '#050505',
          strokeOpacity: 0.24,
          strokeWeight: 8,
          fillOpacity: 0,
          clickable: false,
          zIndex: 2,
          map,
        });
        const boundaryCore = new maps.Polygon({
          paths: indiaPath,
          strokeColor: '#050505',
          strokeOpacity: 0.98,
          strokeWeight: 2.4,
          fillOpacity: 0,
          clickable: false,
          zIndex: 3,
          map,
        });

        maps.event.addListenerOnce(map, 'tilesloaded', () => {
          if (disposed) return;
          window.clearTimeout(slowTimer);
          setMapLoading(false);
          setMapSlow(false);
          setMapError('');
        });

        // Keep overlay references on the map so cleanup can detach them.
        map.__aeroOverlays = [boundaryGlow, boundaryCore];
      })
      .catch((error) => {
        if (disposed) return;
        window.clearTimeout(slowTimer);
        setMapLoading(false);
        setMapError(error?.message || 'Google Maps could not be initialized.');
      });

    return () => {
      disposed = true;
      window.clearTimeout(slowTimer);
      const map = mapRef.current;
      if (map && window.google?.maps?.event) {
        window.google.maps.event.clearInstanceListeners(map);
        map.__aeroOverlays?.forEach((overlay) => overlay.setMap(null));
        map.data?.setMap(null);
      }
      mapRef.current = null;
      if (mapContainer.current) mapContainer.current.replaceChildren();
    };
  }, []);

  return <div className="india-map-fullscreen">
    <div ref={mapContainer} className="india-map-canvas" />
    <div className="map-route-titlebar" aria-label="Selected flight route">
      <div className="map-route-city map-route-city--boarding">
        <span className="map-route-eyebrow">BOARDING FROM</span>
        <strong>{boardingCity?.city || boardingCity?.airport_name || boardingCode}</strong>
        <small>{boardingCode}</small>
      </div>
      <button className="map-route-book-button" type="button" onClick={onSearch} disabled={boardingCode === destinationCode}>
        <Plane size={15} aria-hidden="true" />
        <span>Book flight</span>
        <ArrowRight size={14} aria-hidden="true" />
      </button>
      <div className="map-route-city map-route-city--destination">
        <span className="map-route-eyebrow">DESTINATION</span>
        <strong>{destinationCity?.city || destinationCity?.airport_name || destinationCode}</strong>
        <small>{destinationCode}</small>
      </div>
    </div>
    {(mapLoading || mapError) && <div className="aero-map-loading" role="status" aria-live="polite">
      {!mapError && <span className="aero-map-loading__spinner" />}
      <strong>{mapError ? 'Google Maps needs configuration' : mapSlow ? 'Still loading map…' : 'Loading map…'}</strong>
      <span>{mapError || (mapSlow ? 'Google Maps is responding slowly. Please wait.' : 'Preparing high-quality vector map tiles')}</span>
    </div>}
    <section className="destination-city-panel boarding-city-panel" aria-label="Boarding menu">
      <div className="destination-city-heading">
        <span className="destination-city-kicker">START YOUR JOURNEY</span>
        <strong>Boarding Menu</strong>
      </div>
      <div className="destination-city-list">
        {citiesLoading ? <div className="upcoming-flights-state">Loading boarding cities…</div>
          : citiesError ? <div className="upcoming-flights-state upcoming-flights-error">{citiesError}</div>
          : boardingCities.map((city) => (
          <button
            className={`destination-city-item ${boardingCode === city.airport_code ? 'city-selected' : ''} ${destinationCode === city.airport_code ? 'city-unavailable' : ''}`}
            key={city.airport_code}
            type="button"
            disabled={destinationCode === city.airport_code}
            aria-label={destinationCode === city.airport_code ? `${city.city} is already selected as destination` : `Select ${city.city} as boarding city`}
            onMouseEnter={() => { if (destinationCode !== city.airport_code) flyToCity(city); }}
            onFocus={() => { if (destinationCode !== city.airport_code) flyToCity(city); }}
            onClick={() => { if (destinationCode === city.airport_code) return; onSelectBoarding?.({code:city.airport_code,name:city.city}); flyToCity(city); }}
          >
            <span className="destination-city-code">{city.airport_code}</span>
            <span>{city.city}</span>
          </button>
        ))}
      </div>
    </section>
    <section className="destination-city-panel" aria-label="Destination city">
      <div className="destination-city-heading">
        <span className="destination-city-kicker">EXPLORE INDIA</span>
        <strong>Destination City</strong>
      </div>
      <div className="destination-city-list">
        {citiesLoading ? <div className="upcoming-flights-state">Loading destination cities…</div>
          : citiesError ? <div className="upcoming-flights-state upcoming-flights-error">{citiesError}</div>
          : destinationCities.map((city) => (
          <button
            className={`destination-city-item ${destinationCode === city.airport_code ? 'city-selected' : ''} ${boardingCode === city.airport_code ? 'city-unavailable' : ''}`}
            key={city.airport_code}
            type="button"
            disabled={boardingCode === city.airport_code}
            aria-label={boardingCode === city.airport_code ? `${city.city} is already selected as boarding city` : `Select ${city.city} as destination city`}
            onMouseEnter={() => { if (boardingCode !== city.airport_code) flyToCity(city); }}
            onFocus={() => { if (boardingCode !== city.airport_code) flyToCity(city); }}
            onClick={() => { if (boardingCode === city.airport_code) return; onSelectDestination?.({code:city.airport_code,name:city.city}); flyToCity(city); }}
          >
            <span className="destination-city-code">{city.airport_code}</span>
            <span>{city.city}</span>
          </button>
        ))}
      </div>
    </section>
    <section className={`upcoming-flights-drawer ${flightsPanelOpen ? 'is-open' : ''}`} aria-label="Upcoming flights">
      <button
        className="upcoming-flights-toggle"
        type="button"
        aria-expanded={flightsPanelOpen}
        onClick={() => setFlightsPanelOpen(open => !open)}
      >
        <span className="upcoming-flights-toggle__icon"><Plane size={16}/></span>
        <span className="upcoming-flights-toggle__copy">
          <strong>Upcoming Flights</strong>
          <small>{upcomingFlightsLoading ? 'Loading live schedule…' : `${upcomingFlights.length} upcoming flight${upcomingFlights.length === 1 ? '' : 's'}`}</small>
        </span>
        {flightsPanelOpen ? <ChevronDown size={17}/> : <ChevronUp size={17}/>}
      </button>
      <div className="upcoming-flights-content" aria-hidden={!flightsPanelOpen}>
        <div className="upcoming-flights-heading">
          <span className="destination-city-kicker">LIVE DATABASE SCHEDULE</span>
          <strong>All upcoming flights</strong>
        </div>
        {upcomingFlightsLoading ? <div className="upcoming-flights-state">Loading flight details…</div>
          : upcomingFlightsError ? <div className="upcoming-flights-state upcoming-flights-error">{upcomingFlightsError}</div>
          : upcomingFlights.length === 0 ? <div className="upcoming-flights-state">No upcoming flights are currently listed.</div>
          : <div className="upcoming-flights-list">
            {upcomingFlights.map(flight => (
              <article className="upcoming-flight-row" key={flight.flight_id}>
                <div className="upcoming-flight-row__top">
                  <strong>{flight.flight_no}</strong>
                  <span>{flight.airline}</span>
                  <b>₹{Number(flight.price || 0).toLocaleString('en-IN')}</b>
                </div>
                <div className="upcoming-flight-route">
                  <div><strong>{flight.from_airport_code}</strong><small>{flight.from_city}</small></div>
                  <span className="upcoming-flight-route__line"/>
                  <div className="upcoming-flight-route__destination"><strong>{flight.to_airport_code}</strong><small>{flight.to_city}</small></div>
                </div>
                <div className="upcoming-flight-meta">
                  <span><CalendarDays size={11}/>{flight.departure_time?.replace('T', ' ').slice(0, 16) || 'Schedule pending'}</span>
                  <span><Clock3 size={11}/>{flight.arrival_time?.slice(11, 16) || '—'}</span>
                  <span><Users size={11}/>{flight.seats_available} seats</span>
                </div>
              </article>
            ))}
          </div>}
      </div>
    </section>
  </div>;
}
