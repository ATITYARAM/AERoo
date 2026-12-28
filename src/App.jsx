import { useEffect, useMemo, useState } from 'react';
import IndiaMap from './components/IndiaMap';
import { Plane, ArrowLeftRight, CalendarDays, Users, Search, ArrowRight, Clock3, Luggage, Check, ChevronRight, Ticket, LayoutDashboard, LogOut, Menu, X, MapPin, CreditCard, CircleCheck, Plus, Minus } from 'lucide-react';

const flights = [
  { id:'AR 204', airline:'AERO AIR', code:'AA', from:'MAA', to:'DEL', depart:'06:20', arrive:'09:15', duration:'2h 55m', stops:'Non-stop', price:4890, seats:8 },
  { id:'AR 618', airline:'SKYWAYS', code:'SW', from:'MAA', to:'DEL', depart:'09:40', arrive:'12:35', duration:'2h 55m', stops:'Non-stop', price:5320, seats:12 },
  { id:'AR 730', airline:'NORTHSTAR', code:'NS', from:'MAA', to:'DEL', depart:'14:10', arrive:'17:25', duration:'3h 15m', stops:'Non-stop', price:4250, seats:5 },
  { id:'AR 205', airline:'AERO AIR', code:'AA', from:'DEL', to:'MAA', depart:'07:15', arrive:'10:10', duration:'2h 55m', stops:'Non-stop', price:4750, seats:9 },
  { id:'AR 619', airline:'SKYWAYS', code:'SW', from:'DEL', to:'MAA', depart:'12:30', arrive:'15:25', duration:'2h 55m', stops:'Non-stop', price:5180, seats:6 },
];

const money = n => '₹' + n.toLocaleString('en-IN');
const API_BASE = 'https://aero-api-production-4ea0a17b.up.railway.app';
const initialSearch = { from:'Chennai (MAA)', to:'New Delhi (DEL)', date:'2026-12-28', passengers:1, trip:'one-way' };

function App() {
  const [page,setPage] = useState('map');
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

  const filteredFlights = useMemo(() => flights.filter(f => f.from === (search.from.includes('Chennai')?'MAA':'DEL') && f.to === (search.to.includes('New Delhi')?'DEL':'MAA')), [search]);
  const go = p => { setPage(p); setMobileNav(false); setNotice(''); window.scrollTo({top:0,behavior:'smooth'}); };
  const update = (key,value) => setSearch(s=>({...s,[key]:value}));
  const notify = message => { setNotice(message); window.setTimeout(()=>setNotice(''),3200); };
  const reserve = () => {
    if (!passenger.name.trim() || !passenger.email.trim() || !passenger.phone.trim()) return notify('Please complete the required passenger details.');
    const item = { pnr:'AE'+Math.random().toString(36).slice(2,8).toUpperCase(), flight:selected, seat, passenger, date:search.date, status:'Confirmed' };
    setBooking(item); setBookings(old=>[item,...old]); go('confirmation');
  };

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?'sidebar-open':''}`}>
      <div className="brand"><span className="brand-mark"><Plane size={19}/></span><span>AERO<small>FLIGHT RESERVATIONS</small></span></div>
      <div className="nav-label">MENU</div>
      <button className={`nav-item ${page==='map'||page==='search'||page==='results'?'active':''}`} onClick={()=>go('map')}><Search size={17}/> Book a flight</button>
      <button className={`nav-item ${page==='bookings'?'active':''}`} onClick={()=>go('bookings')}><Ticket size={17}/> Booking</button>

    </aside>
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

function PageHeading({eyebrow,title,description,step}) { return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{step&&<div className="step-pill">STEP {step} <span>OF 3</span></div>}</div> }

function SearchPage({search,update,onSearch}) {
  return <><PageHeading eyebrow="PLAN YOUR JOURNEY" title="Where to next?" description="Find a flight that fits your plans."/>
    <section className="hero-panel"><div className="panel-top"><div><span className="panel-kicker">FLIGHT SEARCH</span><h2>Your next journey starts here.</h2></div><span className="panel-icon"><Plane size={22}/></span></div>
      <div className="trip-switch"><button className={search.trip==='one-way'?'selected':''} onClick={()=>update('trip','one-way')}>One way</button><button className={search.trip==='round-trip'?'selected':''} onClick={()=>update('trip','round-trip')}>Round trip</button></div>
      <div className="search-grid"><label className="field"><span>FROM</span><div><MapPin/><select value={search.from} onChange={e=>update('from',e.target.value)}><option>Chennai (MAA)</option><option>New Delhi (DEL)</option></select></div></label>
      <button className="swap-button" title="Swap destinations" onClick={()=>{update('from',search.to);update('to',search.from)}}><ArrowLeftRight size={17}/></button>
      <label className="field"><span>TO</span><div><MapPin/><select value={search.to} onChange={e=>update('to',e.target.value)}><option>New Delhi (DEL)</option><option>Chennai (MAA)</option><option>Mumbai (BOM)</option><option>Bengaluru (BLR)</option></select></div></label>
      <label className="field"><span>DEPARTURE</span><div><CalendarDays/><input type="date" value={search.date} onChange={e=>update('date',e.target.value)}/></div></label>
      <label className="field"><span>TRAVELLERS</span><div><Users/><select value={search.passengers} onChange={e=>update('passengers',Number(e.target.value))}>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n} {n===1?'Adult':'Adults'}</option>)}</select></div></label></div>
      <button className="primary-button search-button" onClick={onSearch}><Search size={17}/> Search flights <ArrowRight size={17}/></button>
    </section>

  </>;
}
function ShieldIcon(){return <CircleCheck/>}
function Feature({icon,title,text}){return <div className="feature-card"><div className="feature-icon">{icon}</div><b>{title}</b><p>{text}</p></div>}

function ResultsPage({search,flights,selected,onSelect,onBack}) {
  return <><button className="back-link" onClick={onBack}><ArrowLeftRight size={15}/> Edit search</button><PageHeading eyebrow="AVAILABLE FLIGHTS" title="Choose your flight" description={`${search.from} to ${search.to} · ${search.date} · ${search.passengers} traveller(s)`}/>
    <div className="results-layout"><div className="flight-list">{flights.map(f=><article className={`flight-card ${selected.id===f.id?'flight-selected':''}`} key={f.id}><div className="flight-airline"><div className="airline-logo">{f.code}</div><div><b>{f.airline}</b><small>{f.id}</small></div><span className="direct-tag">{f.stops}</span></div><div className="flight-times"><div><strong>{f.depart}</strong><b>{f.from}</b></div><div className="flight-duration"><small>{f.duration}</small><span/><small>{f.stops}</small></div><div className="align-right"><strong>{f.arrive}</strong><b>{f.to}</b></div></div><div className="flight-bottom"><span><Luggage size={15}/> Cabin baggage included</span><span>{f.seats} seats left</span><div className="fare">{money(f.price)} <small>/ person</small></div><button className="small-button" onClick={()=>onSelect(f)}>Select <ArrowRight size={14}/></button></div></article>)}</div><aside className="summary-card"><span className="panel-kicker">YOUR SEARCH</span><h3>Trip summary</h3><div className="summary-route"><b>{search.from.slice(-4,-1)}</b><ArrowRight/><b>{search.to.slice(-4,-1)}</b></div><p>{search.date}</p><div className="summary-line"><span>Travellers</span><b>{search.passengers}</b></div><div className="summary-line"><span>Trip type</span><b>{search.trip}</b></div></aside></div>
  </>;
}

function PassengerPage({passenger,setPassenger,selected,search,seat,setSeat,onBack,onContinue}) {
  const set=(k,v)=>setPassenger(p=>({...p,[k]:v}));
  return <><button className="back-link" onClick={onBack}>← Back to flights</button><PageHeading eyebrow="COMPLETE YOUR RESERVATION" title="Passenger details" description="Enter the details exactly as they appear on your travel ID." step="02"/>
    <div className="booking-layout"><section className="form-card"><h2>Primary passenger</h2><p className="muted">All fields marked with * are required.</p><div className="form-grid"><label className="field full"><span>FULL NAME *</span><input placeholder="As shown on ID" value={passenger.name} onChange={e=>set('name',e.target.value)}/></label><label className="field"><span>EMAIL ADDRESS *</span><input type="email" placeholder="you@example.com" value={passenger.email} onChange={e=>set('email',e.target.value)}/></label><label className="field"><span>PHONE NUMBER *</span><input type="tel" placeholder="+91 98765 43210" value={passenger.phone} onChange={e=>set('phone',e.target.value)}/></label><label className="field"><span>DATE OF BIRTH</span><input type="date" value={passenger.dob} onChange={e=>set('dob',e.target.value)}/></label><label className="field"><span>GENDER</span><select value={passenger.gender} onChange={e=>set('gender',e.target.value)}><option>Prefer not to say</option><option>Female</option><option>Male</option><option>Other</option></select></label></div>
      <div className="seat-section"><div><h2>Choose a seat</h2><p className="muted">Select your preferred seat. Seat map is illustrative.</p></div><div className="seat-map"><div className="seat-legend"><span><i className="seat-dot available"/> Available</span><span><i className="seat-dot chosen"/> Selected</span><span><i className="seat-dot occupied"/> Occupied</span></div><div className="seat-grid">{['A','B','C','D','E','F'].map((s,i)=><button key={s} className={`seat ${seat===`12${s}`?'chosen':''} ${['B','E'].includes(s)?'occupied':''}`} disabled={['B','E'].includes(s)} onClick={()=>setSeat('12'+s)}>{s}</button>)}</div><small>ROW 12 · FRONT CABIN</small></div></div>
      <button className="primary-button full-button" onClick={onContinue}>Confirm reservation <ArrowRight size={17}/></button></section>
      <aside className="summary-card"><span className="panel-kicker">BOOKING SUMMARY</span><h3>{selected.airline}</h3><div className="summary-route"><b>{selected.from}</b><ArrowRight/><b>{selected.to}</b></div><p>{selected.id} · {selected.duration}</p><div className="summary-line"><span>Departure</span><b>{selected.depart}</b></div><div className="summary-line"><span>Date</span><b>{search.date}</b></div><div className="summary-line"><span>Seat</span><b>{seat}</b></div><div className="total-line"><span>Total fare</span><b>{money(selected.price*search.passengers)}</b></div><small className="muted">Demo wireframe: no payment is processed.</small></aside></div>
  </>;
}

function ConfirmationPage({booking,onBookings,onNew}) {
  if(!booking) return <div className="empty-state"><Ticket/><h2>No booking selected</h2><button className="primary-button" onClick={onNew}>Search flights</button></div>;
  return <div className="confirmation-wrap"><div className="success-icon"><Check size={30}/></div><div className="eyebrow">RESERVATION CREATED</div><h1>You're all set.</h1><p className="muted">Your demo reservation has been confirmed. Keep your booking reference handy.</p><div className="ticket-card"><div className="ticket-top"><div className="brand small-brand"><span className="brand-mark"><Plane size={15}/></span>AERO</div><span className="confirmed"><span/> CONFIRMED</span></div><div className="pnr-block"><small>BOOKING REFERENCE / PNR</small><strong>{booking.pnr}</strong></div><div className="ticket-route"><div><small>FROM</small><strong>{booking.flight.from}</strong><span>{booking.flight.depart}</span></div><Plane className="ticket-plane"/><div className="align-right"><small>TO</small><strong>{booking.flight.to}</strong><span>{booking.flight.arrive}</span></div></div><div className="ticket-details"><div><small>PASSENGER</small><b>{booking.passenger.name}</b></div><div><small>FLIGHT</small><b>{booking.flight.id}</b></div><div><small>DATE</small><b>{booking.date}</b></div><div><small>SEAT</small><b>{booking.seat}</b></div></div><div className="ticket-total"><span>DEMO TOTAL</span><b>{money(booking.flight.price)}</b></div></div><div className="confirmation-actions"><button className="primary-button" onClick={onBookings}>View my bookings <ArrowRight size={16}/></button><button className="secondary-button" onClick={onNew}>Book another flight</button></div><p className="demo-note">This is a frontend demonstration. No real airline booking or payment has taken place.</p></div>;
}

function BookingsPage({bookings,loading,error,onRefresh,onNew}) {
  const columns = bookings.length ? Object.keys(bookings[0]) : [];
  const formatKey = key => key.replace(/_/g, ' ').replace(/\\b\\w/g, letter => letter.toUpperCase());
  const formatValue = value => value == null || value === '' ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value);
  return <><PageHeading eyebrow="RESERVATION RECORDS" title="Booking" description="Live records retrieved directly from the AERO bookings database."/><div className="bookings-toolbar"><span>{loading ? 'Refreshing records…' : `${bookings.length} database record(s)`}</span><div className="booking-actions"><button className="secondary-button" onClick={onRefresh}>Refresh</button><button className="primary-button" onClick={onNew}><Plus size={16}/> New booking</button></div></div>{error?<div className="empty-state"><h2>Could not load bookings</h2><p className="muted">{error}</p><button className="secondary-button" onClick={onRefresh}>Try again</button></div>:loading?<div className="empty-state"><div className="empty-icon"><Ticket/></div><h2>Loading live records</h2><p className="muted">Connecting to the bookings database…</p></div>:bookings.length===0?<div className="empty-state"><div className="empty-icon"><Ticket/></div><h2>No booking records</h2><p className="muted">The bookings table currently has no records.</p><button className="secondary-button" onClick={onNew}>Book a flight</button></div>:<div className="live-bookings-table-wrap"><table className="live-bookings-table"><thead><tr>{columns.map(column=><th key={column}>{formatKey(column)}</th>)}</tr></thead><tbody>{bookings.map((row,index)=><tr key={row.booking_id ?? row.id ?? index}>{columns.map(column=><td key={column}>{formatValue(row[column])}</td>)}</tr>)}</tbody></table></div>}</>;
}

export default App;