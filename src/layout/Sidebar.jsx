import React from 'react';
import { Plane, Search, Ticket } from 'lucide-react';
export default function Sidebar({ activePage, mobileNav, onNavigate }) {
  return <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
    <div className="brand"><span className="brand-mark"><Plane size={19}/></span><span>AERO<small>FLIGHT RESERVATIONS</small></span></div>
    <div className="nav-label">MENU</div>
    <button className={`nav-item ${activePage !== 'bookings' ? 'active' : ''}`} onClick={() => onNavigate('map')}><Search size={17}/> Book a flight</button>
    <button className={`nav-item ${activePage === 'bookings' ? 'active' : ''}`} onClick={() => onNavigate('bookings')}><Ticket size={17}/> Booking</button>
  </aside>;
}
