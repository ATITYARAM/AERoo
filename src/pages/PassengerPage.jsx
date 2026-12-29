import React from 'react';
import { ArrowRight, Plane, ShieldCheck } from 'lucide-react';
import PageHeading from '../components/PageHeading.jsx';

const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');

function PassengerPage({passengers,setPassengers,selected,search,onBack,onContinue,submitting}) {
  const updatePassenger = (index,key,value) => {
    setPassengers(current=>current.map((passenger,i)=>i===index?{...passenger,[key]:value}:passenger));
  };
  return <>
    <button className="back-link" onClick={onBack}>← Back to flights</button>
    <PageHeading eyebrow="COMPLETE YOUR RESERVATION" title="Passenger details" description="Passenger information is saved to the AERO database with the booking." step="02"/>
    <div className="booking-layout">
      <section className="form-card">
        {passengers.map((passenger,index)=><div className="passenger-form-block" key={index}>
          <h2>{passengers.length>1?`Passenger ${index+1}`:'Passenger details'}</h2>
          <p className="muted">Enter the passenger's name and contact details.</p>
          <div className="form-grid">
            <label className="field full"><span>FULL NAME *</span><input maxLength="100" placeholder="As shown on travel ID" value={passenger.fullName} onChange={e=>updatePassenger(index,'fullName',e.target.value)} autoComplete="name"/></label>
            <label className="field"><span>EMAIL ADDRESS *</span><input type="email" maxLength="100" placeholder="you@example.com" value={passenger.email} onChange={e=>updatePassenger(index,'email',e.target.value)} autoComplete="email"/></label>
            <label className="field"><span>PHONE NUMBER *</span><input type="tel" maxLength="15" placeholder="+91 98765 43210" value={passenger.phone} onChange={e=>updatePassenger(index,'phone',e.target.value)} autoComplete="tel"/></label>
          </div>
        </div>)}
        <div className="seat-section">
          <div><h2>Seat assignment</h2><p className="muted">A seat is assigned from the live flight inventory when the booking is confirmed.</p></div>
          <div className="seat-assignment-note"><ShieldCheck size={18}/><span>Seat allocation and remaining capacity are checked and saved together in one database transaction.</span></div>
        </div>
        <button className="primary-button full-button" onClick={onContinue} disabled={submitting || !selected?.bookable}>
          {submitting?'Saving booking…':`Confirm booking · ${passengers.length} traveller(s)`} <ArrowRight size={17}/>
        </button>
      </section>
      <aside className="summary-card"><span className="panel-kicker">BOOKING SUMMARY</span><h3>{selected.airline}</h3><div className="summary-route"><b>{selected.from_airport_code}</b><ArrowRight/><b>{selected.to_airport_code}</b></div><p>{selected.flight_no} · Flight ID {selected.flight_id}</p><div className="summary-line"><span>Departure</span><b>{selected.departure_time?.replace('T',' ')}</b></div><div className="summary-line"><span>Travellers</span><b>{search.passengers}</b></div><div className="summary-line"><span>Fare / passenger</span><b>{money(selected.price)}</b></div><div className="total-line"><span>Total fare</span><b>{money(Number(selected.price)*passengers.length)}</b></div><small className="muted">Fare is calculated by the backend from the selected flight record.</small></aside>
    </div>
  </>;
}
export default PassengerPage;
