import React from 'react';
import { ArrowLeftRight, CalendarDays, Users, Search, ArrowRight, MapPin, Plane } from 'lucide-react';
import PageHeading from '../components/PageHeading.jsx';

function SearchPage({ search, update, onSearch, airports, airportsLoading, airportsError }) {
  const airportLabel = airport => `${airport.airport_name || airport.city} (${airport.airport_code})`;

  return <>
    <PageHeading eyebrow="PLAN YOUR JOURNEY" title="Where to next?" description="Find a flight from the live AERO airport and flight records."/>
    <section className="hero-panel">
      <div className="panel-top">
        <div><span className="panel-kicker">FLIGHT SEARCH · ONE WAY</span><h2>Your next journey starts here.</h2></div>
        <span className="panel-icon"><Plane size={22}/></span>
      </div>
      {airportsError && <div className="form-message error-message">{airportsError}</div>}
      <div className="search-grid">
        <label className="field">
          <span>FROM</span>
          <div><MapPin/><select value={search.from} onChange={e=>update('from',e.target.value)} disabled={airportsLoading}>
            {airports.map(airport=><option key={airport.airport_id} value={airport.airport_code}>{airportLabel(airport)}</option>)}
          </select></div>
        </label>
        <button className="swap-button" title="Swap destinations" onClick={()=>{update('from',search.to);update('to',search.from)}} disabled={!airports.length}><ArrowLeftRight size={17}/></button>
        <label className="field">
          <span>TO</span>
          <div><MapPin/><select value={search.to} onChange={e=>update('to',e.target.value)} disabled={airportsLoading}>
            {airports.map(airport=><option key={airport.airport_id} value={airport.airport_code}>{airportLabel(airport)}</option>)}
          </select></div>
        </label>
        <label className="field">
          <span>DEPARTURE DATE · OPTIONAL</span>
          <div><CalendarDays/><input type="date" min={search.minimumDate} max={search.maximumDate} value={search.date || ''} onChange={e=>update('date',e.target.value)}/></div>
          <small className="muted">Leave blank to see all available flights in the next 90 days.</small>
        </label>
        <label className="field">
          <span>TRAVELLERS</span>
          <div><Users/><select value={search.passengers} onChange={e=>update('passengers',Number(e.target.value))}>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n} {n===1?'Adult':'Adults'}</option>)}</select></div>
        </label>
      </div>
      <button className="primary-button search-button" onClick={onSearch} disabled={airportsLoading || !!airportsError || airports.length < 2 || search.from === search.to}>
        <Search size={17}/> Search flights <ArrowRight size={17}/>
      </button>
      {search.from === search.to && <p className="muted validation-note">Choose two different airports.</p>}
    </section>
  </>;
}
export default SearchPage;
