import { useEffect, useMemo, useState } from 'react';
import IndiaMap from './components/IndiaMap';
import Sidebar from './layout/Sidebar.jsx';
import SearchPage from './pages/SearchPage.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import PassengerPage from './pages/PassengerPage.jsx';
import ConfirmationPage from './pages/ConfirmationPage.jsx';
import BookingsPage from './pages/BookingsPage.jsx';
import { Plane, ArrowLeftRight, CalendarDays, Users, Search, ArrowRight, Clock3, Luggage, Check, ChevronRight, Ticket, LayoutDashboard, LogOut, Menu, X, MapPin, CreditCard, CircleCheck, Plus, Minus } from 'lucide-react';

const flights = [
  { id:'AR 204', airline:'AERO AIR', code:'AA', from:'MAA', to:'DEL', depart:'06:20', arrive:'09:15', duration:'2h 55m', stops:'Non-stop', price:4890, seats:8 },
  { id:'AR 618', airline:'SKYWAYS', code:'SW', from:'MAA', to:'DEL', depart:'09:40', arrive:'12:35', duration:'2h 55m', stops:'Non-stop', price:5320, seats:12 },
  { id:'AR 730', airline:'NORTHSTAR', code:'NS', from:'MAA', to:'DEL', depart:'14:10', arrive:'17:25', duration:'3h 15m', stops:'Non-stop', price:4250, seats:5 },
  { id:'AR 205', airline:'AERO AIR', code:'AA', from:'DEL', to:'MAA', depart:'07:15', arrive:'10:10', duration:'2h 55m', stops:'Non-stop', price:4750, seats:9 },
  { id:'AR 619', airline:'SKYWAYS', code:'SW', from:'DEL', to:'MAA', depart:'12:30', arrive:'15:25', duration:'2h 55m', stops:'Non-stop', price:5180, seats:6 },
];

const money = n => '₹' + n.toLocaleString('en-IN');
const ROUTES = { map: '/', bookings: '/booking', search: '/search', results: '/flights', passenger: '/passenger', confirmation: '/confirmation' };
const pageFromPath = () => {
  const requestedRoute = new URLSearchParams(window.location.search).get('route');
  if (requestedRoute) {
    const restoredPath = '/AERoo' + (requestedRoute === '/' ? '/' : requestedRoute);
    window.history.replaceState({}, '', restoredPath);
  }
  const path = window.location.pathname.endsWith('/') ? window.location.pathname.slice(0, -1) || '/' : window.location.pathname;
  const base = '/AERoo';
  const route = path.startsWith(base) ? path.slice(base.length) || '/' : path;
  return Object.entries(ROUTES).find(([, value]) => value === route)?.[0] || 'map';
};

const API_BASE = 'https://aero-api-production-4ea0a17b.up.railway.app';
const initialSearch = { from:'Chennai (MAA)', to:'New Delhi (DEL)', date:'2026-12-28', passengers:1, trip:'one-way' };

function App() {
  const [page,setPage] = useState(pageFromPath);
  const [search,setSearch] = useState(initialSearch);
  const [selected,setSelected] = useState(flights[0]);
  const [seat,setSeat] = useState('12A');
  const [bookings,setBookings] = useState([]);
  const [liveBookings,setLiveBookings] = useState([]);
  const [bookingsLoading,setBookingsLoading] = useState(false);
  const [bookingsError,setBookingsError] = useState('');
  const [bookingsRefresh,setBookingsRefresh] = useState(0);
  const [passenger,setPassenger] = useState({ name:'', email:'', phone:'', dob:'', gender:'Prefer not to say' });
  const [mobileNav,setMobileNav] = useState(false);
  const [notice,setNotice] = useState('');
  const [booking,setBooking] = useState(null);

  useEffect(() => {
    if (page !== 'bookings') return;
    const controller = new AbortController();
    setBookingsLoading(true);
    setBookingsError('');
    fetch(`${API_BASE}/api/bookings`, { signal: controller.signal, cache: 'no-store' })
      .then(response => {
        if (!response.ok) throw new Error(`Bookings service returned ${response.status}`);
        return response.json();
      })
      .then(rows => setLiveBookings(Array.isArray(rows) ? rows : []))
      .catch(error => { if (error.name !== 'AbortError') setBookingsError('Unable to load live bookings. Please try again.'); })
      .finally(() => { if (!controller.signal.aborted) setBookingsLoading(false); });
    return () => controller.abort();
  }, [page, bookingsRefresh]);

  useEffect(() => {
    const syncRoute = () => { setPage(pageFromPath()); setMobileNav(false); };
    window.addEventListener('popstate', syncRoute);
    return () => window.removeEventListener('popstate', syncRoute);
  }, []);

  const filteredFlights = useMemo(() => flights.filter(f => f.from === (search.from.includes('Chennai')?'MAA':'DEL') && f.to === (search.to.includes('New Delhi')?'DEL':'MAA')), [search]);
  const go = p => { const nextPath = '/AERoo' + (ROUTES[p] === '/' ? '/' : ROUTES[p]); if (window.location.pathname !== nextPath) window.history.pushState({ page: p }, '', nextPath); setPage(p); setMobileNav(false); setNotice(''); window.scrollTo({top:0,behavior:'smooth'}); };
  const update = (key,value) => setSearch(s=>({...s,[key]:value}));
  const notify = message => { setNotice(message); window.setTimeout(()=>setNotice(''),3200); };
  const reserve = () => {
    if (!passenger.name.trim() || !passenger.email.trim() || !passenger.phone.trim()) return notify('Please complete the required passenger details.');
    const item = { pnr:'AE'+Math.random().toString(36).slice(2,8).toUpperCase(), flight:selected, seat, passenger, date:search.date, status:'Confirmed' };
    setBooking(item); setBookings(old=>[item,...old]); go('confirmation');
  };

  return <div className="app-shell">
    <Sidebar activePage={page} mobileNav={mobileNav} onNavigate={go}/>
    {mobileNav && <button className="scrim" onClick={()=>setMobileNav(false)} aria-label="Close menu"/>}
    <main className={`main-area ${page==='map' ? 'map-only-layout' : ''}`}>
      {page!=='map' && <header className="topbar"><button className="mobile-menu icon-button" onClick={()=>setMobileNav(!mobileNav)} aria-label="Toggle menu">{mobileNav?<X/>:<Menu/>}</button></header>}
      <div className={page==='map' ? 'map-only-content' : 'content'}>
        {notice && <div className="toast">{notice}</div>}
        {page==='map' && <IndiaMap
          boardingCode={search.from.match(/\(([A-Z]{3})\)/)?.[1] || 'MAA'}
          destinationCode={search.to.match(/\(([A-Z]{3})\)/)?.[1] || 'DEL'}
          onSelectBoarding={city=>update('from', city.name + ' (' + city.code + ')')}
          onSelectDestination={city=>update('to', city.name + ' (' + city.code + ')')}
          onSearch={()=>go('results')}
        />}
        {page==='search' && <SearchPage search={search} update={update} onSearch={()=>go('results')}/>}
        {page==='results' && <ResultsPage search={search} flights={filteredFlights.length?filteredFlights:flights} selected={selected} onSelect={f=>{setSelected(f);go('passenger')}} onBack={()=>go('map')}/>}
        {page==='passenger' && <PassengerPage passenger={passenger} setPassenger={setPassenger} selected={selected} search={search} seat={seat} setSeat={setSeat} onBack={()=>go('results')} onContinue={reserve}/>}
        {page==='confirmation' && <ConfirmationPage booking={booking} onBookings={()=>go('bookings')} onNew={()=>go('map')}/>}
        {page==='bookings' && <BookingsPage bookings={liveBookings} loading={bookingsLoading} error={bookingsError} onRefresh={()=>setBookingsRefresh(value=>value+1)} onNew={()=>go('map')}/>}
      </div>
      {page!=='map' && <footer className="footer"><span>© 2026 AERO Reservations</span><span>Designed for a smoother journey.</span></footer>}
    </main>
  </div>;
}

export default App;
