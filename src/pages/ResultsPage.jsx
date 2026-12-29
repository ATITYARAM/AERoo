import React from 'react';
import { ArrowLeftRight, ArrowRight, Luggage, Clock3 } from 'lucide-react';
import PageHeading from '../components/PageHeading.jsx';

const formatTime = value => value ? value.slice(11, 16) : '—';
const formatDate = value => value ? value.slice(0, 10) : '—';
const duration = (start, end) => {
  if (!start || !end) return '—';
  const minutes = Math.max(0, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000));
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

function ResultsPage({search,flights,selected,onSelect,onBack,loading,error}) {
  return <>
    <button className="back-link" onClick={onBack}><ArrowLeftRight size={15}/> Edit search</button>
    <PageHeading eyebrow="LIVE DATABASE RESULTS" title="Choose your flight" description={`${search.from} to ${search.to} · ${search.date || "Next 90 days"} · ${search.passengers} traveller(s)`}/>
    {error && <div className="form-message error-message">{error}</div>}
    {loading ? <div className="empty-state"><div className="empty-icon"><Clock3/></div><h2>Searching live flights</h2><p className="muted">Reading current availability from AERO MySQL…</p></div>
    : flights.length === 0 ? <div className="empty-state"><div className="empty-icon"><Luggage/></div><h2>No flights found</h2><p className="muted">There are no available database flights for this route within the selected date range. Try another route or date.</p></div>
    : <div className="results-layout">
      <div className="flight-list">{flights.map(f=>{
        const bookable = Boolean(f.bookable) && Number(f.seats_available) >= Number(search.passengers);
        const departurePassed = !f.bookable;
        return <article className={`flight-card ${selected?.flight_id===f.flight_id?'flight-selected':''}`} key={f.flight_id}>
          <div className="flight-airline"><div className="airline-logo">{String(f.airline||'').slice(0,2).toUpperCase()}</div><div><b>{f.airline}</b><small>Flight {f.flight_no} · Database ID {f.flight_id}</small></div><span className={`direct-tag ${bookable?'':'muted-tag'}`}>{bookable?'AVAILABLE':departurePassed?'NOT BOOKABLE':'LIMITED SEATS'}</span></div>
          <div className="flight-times"><div><strong>{formatTime(f.departure_time)}</strong><b>{f.from_airport_code}</b><small>{f.from_city}</small></div><div className="flight-duration"><small>{duration(f.departure_time,f.arrival_time)}</small><span/><small>{formatDate(f.departure_time)}</small></div><div className="align-right"><strong>{formatTime(f.arrival_time)}</strong><b>{f.to_airport_code}</b><small>{f.to_city}</small></div></div>
          <div className="flight-bottom"><span><Luggage size={15}/> Live seat inventory</span><span>{f.seats_available} seats left</span><div className="fare">₹{Number(f.price).toLocaleString('en-IN')} <small>/ person</small></div><button className="small-button" disabled={!bookable} onClick={()=>onSelect(f)}>{bookable?'Select':'Unavailable'} <ArrowRight size={14}/></button></div>
          {!f.bookable && <p className="muted flight-unavailable-note">This flight has departed or is not open for booking.</p>}
          {f.bookable && !bookable && <p className="muted flight-unavailable-note">Not enough seats for the selected passenger count.</p>}
        </article>;
      })}</div>
      <aside className="summary-card"><span className="panel-kicker">YOUR SEARCH</span><h3>Trip summary</h3><div className="summary-route"><b>{search.from}</b><ArrowRight/><b>{search.to}</b></div><p>{search.date || 'Any departure date · Next 90 days'}</p><div className="summary-line"><span>Travellers</span><b>{search.passengers}</b></div><div className="summary-line"><span>Trip type</span><b>One way</b></div></aside>
    </div>}
  </>;
}
export default ResultsPage;
