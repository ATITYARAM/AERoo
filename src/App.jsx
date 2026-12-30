import { useEffect, useMemo, useState } from 'react';
import IndiaMap from './components/IndiaMap';
import AeroSystemHUD from './components/AeroSystemHUD.jsx';
import Sidebar from './layout/Sidebar.jsx';
import SearchPage from './pages/SearchPage.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import PassengerPage from './pages/PassengerPage.jsx';
import ConfirmationPage from './pages/ConfirmationPage.jsx';
import BookingsPage from './pages/BookingsPage.jsx';
import { Menu, X } from 'lucide-react';

const ROUTES = { map: '/', bookings: '/booking', search: '/search', results: '/flights', passenger: '/passenger', confirmation: '/confirmation' };
const API_BASE = (import.meta.env.VITE_API_BASE || 'https://aero-api-production-4ea0a17b.up.railway.app').replace(/\/$/, '');

function todayInIndia() {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part=>[part.type,part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function addDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const MIN_BOOKING_DATE = todayInIndia();
const MAX_BOOKING_DATE = addDays(MIN_BOOKING_DATE, 90);

function pageFromPath() {
  const requestedRoute = new URLSearchParams(window.location.search).get('route');
  if (requestedRoute) {
    const restoredPath = '/AERoo' + (requestedRoute === '/' ? '/' : requestedRoute);
    window.history.replaceState({}, '', restoredPath);
  }
  const path = window.location.pathname.endsWith('/') ? window.location.pathname.slice(0, -1) || '/' : window.location.pathname;
  const base = '/AERoo';
  const route = path.startsWith(base) ? path.slice(base.length) || '/' : path;
  return Object.entries(ROUTES).find(([, value]) => value === route)?.[0] || 'map';
}

const emptyPassenger = () => ({ fullName: '', email: '', phone: '' });

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    cache: 'no-store'
  });
  const payload = await response.json().catch(()=>null);
  if (!response.ok) {
    throw new Error(payload?.detail || payload?.message || `AERO API returned ${response.status}`);
  }
  return payload;
}

function App() {
  const [page,setPage] = useState(pageFromPath);
  const [airports,setAirports] = useState([]);
  const [boardingCities,setBoardingCities] = useState([]);
  const [destinationCities,setDestinationCities] = useState([]);
  const [mapCitiesLoading,setMapCitiesLoading] = useState(false);
  const [mapCitiesError,setMapCitiesError] = useState('');
  const [upcomingFlights,setUpcomingFlights] = useState([]);
  const [upcomingFlightsLoading,setUpcomingFlightsLoading] = useState(false);
  const [upcomingFlightsError,setUpcomingFlightsError] = useState('');
  const [airportsLoading,setAirportsLoading] = useState(false);
  const [airportsError,setAirportsError] = useState('');
  const [search,setSearch] = useState({ from:'MAA', to:'BOM', date:'', minimumDate:MIN_BOOKING_DATE, maximumDate:MAX_BOOKING_DATE, passengers:1, trip:'one-way' });
  const [flights,setFlights] = useState([]);
  const [flightsLoading,setFlightsLoading] = useState(false);
  const [flightsError,setFlightsError] = useState('');
  const [selected,setSelected] = useState(null);
  const [passengers,setPassengers] = useState([emptyPassenger()]);
  const [bookings,setBookings] = useState([]);
  const [bookingsLoading,setBookingsLoading] = useState(false);
  const [bookingsError,setBookingsError] = useState('');
  const [bookingsRefresh,setBookingsRefresh] = useState(0);
  const [mobileNav,setMobileNav] = useState(false);
  const [notice,setNotice] = useState('');
  const [booking,setBooking] = useState(null);
  const [bookingSubmitting,setBookingSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setAirportsLoading(true);
    apiRequest('/api/airports', { signal: controller.signal })
      .then(rows => {
        const list = Array.isArray(rows) ? rows : [];
        setAirports(list);
        if (list.length) {
          setSearch(current => ({
            ...current,
            from: list.some(a=>a.airport_code===current.from) ? current.from : list[0].airport_code,
            to: list.some(a=>a.airport_code===current.to) && current.to!==current.from
              ? current.to : (list.find(a=>a.airport_code!==current.from)?.airport_code || '')
          }));
        }
      })
      .catch(error => { if(error.name!=='AbortError') setAirportsError(error.message || 'Unable to load airports from AERO.'); })
      .finally(()=>{if(!controller.signal.aborted)setAirportsLoading(false);});
    return ()=>controller.abort();
  }, []);

  useEffect(() => {
    if (page !== 'map') return;
    const controller = new AbortController();
    setMapCitiesLoading(true);
    setMapCitiesError('');
    Promise.all([
      apiRequest('/api/airports/boarding', { signal: controller.signal }),
      apiRequest('/api/airports/destinations', { signal: controller.signal })
    ])
      .then(([boarding, destinations]) => {
        setBoardingCities(Array.isArray(boarding) ? boarding : []);
        setDestinationCities(Array.isArray(destinations) ? destinations : []);
      })
      .catch(error => {
        if (error.name !== 'AbortError') setMapCitiesError(error.message || 'Unable to load map cities.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setMapCitiesLoading(false);
      });
    return () => controller.abort();
  }, [page]);

  useEffect(() => {
    if (page !== 'map') return;
    const controller = new AbortController();
    setUpcomingFlightsLoading(true);
    setUpcomingFlightsError('');
    apiRequest('/api/flights', { signal: controller.signal })
      .then(rows => {
        const now = Date.now();
        const upcoming = (Array.isArray(rows) ? rows : [])
          .filter(flight => {
            const departure = new Date(flight.departure_time).getTime();
            return Number.isFinite(departure)
              && departure > now
              && flight.departure_time.slice(0, 10) <= MAX_BOOKING_DATE
              && flight.bookable
              && Number(flight.seats_available) > 0;
          })
          .sort((a,b) => new Date(a.departure_time) - new Date(b.departure_time));
        setUpcomingFlights(upcoming);
      })
      .catch(error => {
        if (error.name !== 'AbortError') setUpcomingFlightsError(error.message || 'Unable to load upcoming flights.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setUpcomingFlightsLoading(false);
      });
    return () => controller.abort();
  }, [page]);

  useEffect(() => {
    if (page !== 'results') return;
    if (!search.from || !search.to || search.from===search.to) {
      setFlights([]);
      setFlightsError('Choose two different airports.');
      return;
    }
    const controller = new AbortController();
    const params = new URLSearchParams({ from: search.from, to: search.to });
    if (search.date) params.set('date', search.date);
    setFlightsLoading(true);
    setFlightsError('');
    apiRequest(`/api/flights?${params.toString()}`, { signal: controller.signal })
      .then(rows=>setFlights(Array.isArray(rows)?rows:[]))
      .catch(error=>{if(error.name!=='AbortError')setFlightsError(error.message || 'Unable to load live flights.');})
      .finally(()=>{if(!controller.signal.aborted)setFlightsLoading(false);});
    return ()=>controller.abort();
  }, [page,search.from,search.to,search.date]);

  useEffect(() => {
    if (page !== 'bookings') return;
    const controller = new AbortController();
    setBookingsLoading(true);
    setBookingsError('');
    apiRequest('/api/bookings', { signal: controller.signal })
      .then(rows=>setBookings(Array.isArray(rows)?rows:[]))
      .catch(error=>{if(error.name!=='AbortError')setBookingsError(error.message || 'Unable to load live bookings.');})
      .finally(()=>{if(!controller.signal.aborted)setBookingsLoading(false);});
    return ()=>controller.abort();
  }, [page,bookingsRefresh]);

  useEffect(() => {
    const syncRoute = () => { setPage(pageFromPath()); setMobileNav(false); };
    window.addEventListener('popstate',syncRoute);
    return ()=>window.removeEventListener('popstate',syncRoute);
  }, []);

  const airportByCode = useMemo(()=>new Map(airports.map(airport=>[airport.airport_code,airport])),[airports]);
  const fromAirport = airportByCode.get(search.from);
  const toAirport = airportByCode.get(search.to);

  const go = target => {
    const nextPath = '/AERoo' + (ROUTES[target] === '/' ? '/' : ROUTES[target]);
    if (window.location.pathname !== nextPath) window.history.pushState({page:target},'',nextPath);
    setPage(target);
    setMobileNav(false);
    setNotice('');
    window.scrollTo({top:0,behavior:'smooth'});
  };

  const update = (key,value) => {
    setSearch(current=>({...current,[key]:value}));
    if (key==='passengers') {
      setPassengers(current=>Array.from({length:value},(_,index)=>current[index] || emptyPassenger()));
    }
    if (key==='from' || key==='to') setSelected(null);
  };

  const notify = message => { setNotice(message); window.setTimeout(()=>setNotice(''),5000); };

  const startSearch = () => {
    if (search.date && (search.date < MIN_BOOKING_DATE || search.date > MAX_BOOKING_DATE)) {
      notify('Choose a departure date within the next 90 days.');
      return;
    }
    if (!search.from || !search.to || search.from === search.to) {
      notify('Choose two different airports.');
      return;
    }
    go('results');
  };

  const reserve = async () => {
    if (!selected) return notify('Select a flight before continuing.');
    if (passengers.some(p=>!p.fullName.trim() || !p.email.trim() || !p.phone.trim())) {
      return notify('Complete the name, email, and phone number for every passenger.');
    }
    setBookingSubmitting(true);
    try {
      const created = await apiRequest('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          flightId: selected.flight_id,
          passengers: passengers.map(p=>({fullName:p.fullName,email:p.email,phone:p.phone}))
        })
      });
      setBooking(created);
      setFlights(current=>current.map(f=>f.flight_id===selected.flight_id
        ? {...f,seats_available:created.seatsAvailable,bookable:created.seatsAvailable>0}
        : f));
      go('confirmation');
    } catch(error) {
      notify(error.message || 'Booking could not be saved. Please try again.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  return <div className="app-shell">
    <Sidebar activePage={page} mobileNav={mobileNav} onNavigate={go}/>
    {mobileNav && <button className="scrim" onClick={()=>setMobileNav(false)} aria-label="Close menu"/>}
    <main className={`main-area ${page==='map'?'map-only-layout':''}`}>
      {page!=='map' && <header className="topbar"><button className="mobile-menu icon-button" onClick={()=>setMobileNav(!mobileNav)} aria-label="Toggle menu">{mobileNav?<X/>:<Menu/>}</button></header>}
      <div className={page==='map'?'map-only-content':'content'}>
        {notice && <div className="toast">{notice}</div>}
        {page==='map' && <IndiaMap
          boardingCode={search.from}
          destinationCode={search.to}
          boardingCities={boardingCities}
          destinationCities={destinationCities}
          citiesLoading={mapCitiesLoading}
          citiesError={mapCitiesError}
          onSelectBoarding={city=>update('from',city.code)}
          onSelectDestination={city=>update('to',city.code)}
          onSearch={()=>go('search')}
          upcomingFlights={upcomingFlights}
          upcomingFlightsLoading={upcomingFlightsLoading}
          upcomingFlightsError={upcomingFlightsError}
        />}
        {page==='search' && <SearchPage search={search} update={update} onSearch={startSearch} airports={airports} airportsLoading={airportsLoading} airportsError={airportsError}/>}
        {page==='results' && <ResultsPage search={{...search,from:fromAirport?.city || search.from,to:toAirport?.city || search.to}} flights={flights} selected={selected} loading={flightsLoading} error={flightsError} onSelect={flight=>{setSelected(flight);go('passenger')}} onBack={()=>go('search')}/>}
        {page==='passenger' && selected && <PassengerPage passengers={passengers} setPassengers={setPassengers} selected={selected} search={search} submitting={bookingSubmitting} onBack={()=>go('results')} onContinue={reserve}/>}
        {page==='confirmation' && <ConfirmationPage booking={booking} onBookings={()=>go('bookings')} onNew={()=>go('search')}/>}
        {page==='bookings' && <BookingsPage bookings={bookings} loading={bookingsLoading} error={bookingsError} onRefresh={()=>setBookingsRefresh(value=>value+1)} onNew={()=>go('search')}/>}
      </div>
      {page!=='map' && <footer className="footer"><span>© 2026 AERO Reservations</span><span>Designed for a smoother journey.</span></footer>}
    </main>
    <AeroSystemHUD currentPage={page} onNavigate={go} />
  </div>;
}

export default App;
