import React from 'react';
import { Ticket, Plus } from 'lucide-react';
import PageHeading from '../components/PageHeading.jsx';
function BookingsPage({bookings,loading,error,onRefresh,onNew}) {
  const columns = bookings.length ? Object.keys(bookings[0]) : [];
  const formatKey = key => key.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  const formatValue = value => value == null || value === '' ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value);
  return <><PageHeading eyebrow="RESERVATION RECORDS" title="Booking" description="Live records retrieved directly from the AERO bookings database."/>
    <div className="bookings-toolbar"><span>{loading ? 'Refreshing records…' : `${bookings.length} database record(s)`}</span><div className="booking-actions"><button className="secondary-button" onClick={onRefresh}>Refresh</button><button className="primary-button" onClick={onNew}><Plus size={16}/> New booking</button></div></div>{error?<div className="empty-state"><h2>Could not load bookings</h2><p className="muted">{error}</p><button className="secondary-button" onClick={onRefresh}>Try again</button></div>:loading?<div className="empty-state"><div className="empty-icon"><Ticket/></div><h2>Loading live records</h2><p className="muted">Connecting to the bookings database…</p></div>:bookings.length===0?<div className="empty-state"><div className="empty-icon"><Ticket/></div><h2>No booking records</h2><p className="muted">The bookings table currently has no records.</p><button className="secondary-button" onClick={onNew}>Book a flight</button></div>:<div className="live-bookings-table-wrap"><table className="live-bookings-table"><thead><tr>{columns.map(column=><th key={column}>{formatKey(column)}</th>)}</tr></thead><tbody>{bookings.map((row,index)=><tr key={row.booking_id ?? row.id ?? index}>{columns.map(column=><td key={column}>{formatValue(row[column])}</td>)}</tr>)}</tbody></table></div>}</>;
}
export default BookingsPage;
