import React from 'react';
import { Check, Plane, ArrowRight } from 'lucide-react';

const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const time = value => value ? value.slice(11,16) : '—';

function ConfirmationPage({booking,onBookings,onNew}) {
  if(!booking) return <div className="empty-state"><h2>No booking selected</h2><button className="primary-button" onClick={onNew}>Search flights</button></div>;
  const flight=booking.flight;
  return <div className="confirmation-wrap">
    <div className="success-icon"><Check size={30}/></div>
    <div className="eyebrow">DATABASE BOOKING CREATED</div>
    <h1>Booking confirmed.</h1>
    <p className="muted">Your reservation has been committed to the AERO database.</p>
    <div className="ticket-card">
      <div className="ticket-top"><div className="brand small-brand"><span className="brand-mark"><Plane size={15}/></span>AERO</div><span className="confirmed"><span/> {booking.status?.toUpperCase()}</span></div>
      <div className="pnr-block"><small>BOOKING REFERENCE / PNR</small><strong>{booking.bookingReference}</strong></div>
      <div className="ticket-route"><div><small>FROM</small><strong>{flight.fromAirportCode}</strong><span>{flight.fromCity} · {time(flight.departureTime)}</span></div><Plane className="ticket-plane"/><div className="align-right"><small>TO</small><strong>{flight.toAirportCode}</strong><span>{flight.toCity} · {time(flight.arrivalTime)}</span></div></div>
      <div className="ticket-details">
        <div><small>FLIGHT</small><b>{flight.airline} · {flight.flightNo}</b></div>
        <div><small>DEPARTURE</small><b>{flight.departureTime?.replace('T',' ')}</b></div>
        <div><small>PASSENGERS / SEATS</small><b>{booking.passengers.map(p=>`${p.fullName} · ${p.seatNumber}`).join(', ')}</b></div>
        <div><small>BOOKING ID(S)</small><b>{booking.bookingIds.join(', ')}</b></div>
      </div>
      <div className="ticket-total"><span>TOTAL FARE · {booking.passengerCount} PASSENGER(S)</span><b>{money(booking.totalAmount)}</b></div>
    </div>
    <div className="confirmation-actions"><button className="primary-button" onClick={onBookings}>View bookings <ArrowRight size={16}/></button><button className="secondary-button" onClick={onNew}>Book another flight</button></div>
    <p className="demo-note">This confirms a reservation record only. No online payment or airline inventory integration is included.</p>
  </div>;
}
export default ConfirmationPage;
