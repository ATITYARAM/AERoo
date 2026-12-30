import { useEffect, useState } from 'react';
import './aeroSystemHud.css';

const API_BASE = (import.meta.env.VITE_API_BASE || 'https://aero-api-production-4ea0a17b.up.railway.app').replace(/\/$/, '');
const TABLES = [
  ['airports', 'AIRPORTS'],
  ['boarding_available_cities', 'BOARDING AVAILABLE CITIES'],
  ['destination_available_cities', 'DESTINATION AVAILABLE CITIES'],
  ['flights', 'FLIGHTS'],
  ['passengers', 'PASSENGERS'],
  ['bookings', 'BOOKINGS'],
];

function displayValue(value) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export default function AeroSystemHUD() {
  const [open, setOpen] = useState(false);
  const [records, setRecords] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadRecords = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE}/api/admin/records`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`AERO API returned ${response.status}`);
      const payload = await response.json();
      setRecords(payload && typeof payload === 'object' ? payload : {});
    } catch (err) {
      setError(err.message || 'Unable to load live database records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handleShortcut = (event) => {
      const isShortcut = event.ctrlKey && event.shiftKey && !event.altKey && !event.metaKey
        && (event.code === 'KeyU' || event.key?.toLowerCase() === 'u');
      if (!isShortcut) return;
      const target = event.target;
      if (target instanceof HTMLElement
        && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(current => !current);
    };
    window.addEventListener('keydown', handleShortcut, true);
    return () => window.removeEventListener('keydown', handleShortcut, true);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    loadRecords();
    const close = event => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  return open ? (
    <div className="aero-secret-hud-backdrop" role="presentation" onMouseDown={event => {
      if (event.target === event.currentTarget) setOpen(false);
    }}>
      <section className="aero-secret-hud aero-records-hud" role="dialog" aria-modal="true" aria-label="AERO live database records">
        <div className="aero-secret-hud-grid" aria-hidden="true" />
        <span className="aero-secret-hud-corner aero-secret-hud-corner--tl" aria-hidden="true" />
        <span className="aero-secret-hud-corner aero-secret-hud-corner--tr" aria-hidden="true" />
        <span className="aero-secret-hud-corner aero-secret-hud-corner--bl" aria-hidden="true" />
        <span className="aero-secret-hud-corner aero-secret-hud-corner--br" aria-hidden="true" />
        <div className="aero-records-scroll">
          {loading && <div className="aero-records-message">LOADING LIVE RECORDS...</div>}
          {error && <div className="aero-records-message aero-records-error">{error}</div>}
          {!loading && !error && TABLES.map(([key, title]) => {
            const rows = Array.isArray(records[key]) ? records[key] : [];
            const columns = rows.length ? Object.keys(rows[0]) : [];
            return (
              <section className="aero-record-table" key={key}>
                <header className="aero-record-table-heading">
                  <h2>{title}</h2>
                  <span>{rows.length} RECORDS</span>
                </header>
                {rows.length === 0 ? (
                  <div className="aero-record-empty">NO RECORDS</div>
                ) : (
                  <div className="aero-record-table-scroll">
                    <table className="aero-record-data">
                      <thead><tr>{columns.map(column => <th key={column}>{column.replaceAll('_', ' ')}</th>)}<th className="aero-record-action-column">ACTION</th></tr></thead>
                      <tbody>{rows.map((row, index) => (
                        <tr key={row.booking_id ?? row.flight_id ?? row.passenger_id ?? row.airport_id ?? index}>
                          {columns.map(column => <td key={column}>{displayValue(row[column])}</td>)}
                          <td className="aero-record-action-column"><button type="button" className="aero-record-delete" aria-label={`Delete control for record ${index + 1} in ${title}`} onClick={() => {}}>DELETE</button></td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </section>
    </div>
  ) : null;
}
