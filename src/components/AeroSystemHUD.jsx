import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Layers3,
  MapPinned,
  Plane,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import './aeroSystemHud.css';

const QUICK_ACTIONS = [
  { page: 'map', code: '01', title: 'MAP CONTROL', description: 'Return to the India route map', icon: MapPinned },
  { page: 'search', code: '02', title: 'FLIGHT SEARCH', description: 'Find flights in the 90-day window', icon: Search },
  { page: 'bookings', code: '03', title: 'BOOKING LEDGER', description: 'Open saved reservation records', icon: Layers3 },
];

const MODULE_NAMES = {
  map: 'MAP CONTROL',
  search: 'FLIGHT SEARCH',
  results: 'FLIGHT RESULTS',
  passenger: 'PASSENGER DETAILS',
  confirmation: 'BOOKING CONFIRMATION',
  bookings: 'BOOKING LEDGER',
};

function formatClock(date) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

function formatDate(date) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date).toUpperCase();
}

export default function AeroSystemHUD({ currentPage = 'map', onNavigate }) {
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleShortcut = (event) => {
      const isShortcut =
        event.ctrlKey &&
        event.shiftKey &&
        !event.altKey &&
        !event.metaKey &&
        (event.code === 'KeyU' || event.key?.toLowerCase() === 'u');

      if (!isShortcut) return;

      const target = event.target;
      const isEditing =
        target instanceof HTMLElement &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

      if (isEditing) return;

      event.preventDefault();
      event.stopPropagation();
      setOpen((current) => !current);
    };

    window.addEventListener('keydown', handleShortcut, true);
    return () => window.removeEventListener('keydown', handleShortcut, true);
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    const handleEscape = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [open]);

  const navigate = (page) => {
    setOpen(false);
    onNavigate?.(page);
  };

  return (
    <>
      {open && (
        <div
          className="aero-secret-hud-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <section
            className="aero-secret-hud"
            role="dialog"
            aria-modal="true"
            aria-labelledby="aero-secret-hud-title"
          >
            <div className="aero-secret-hud-grid" aria-hidden="true" />
            <span className="aero-secret-hud-corner aero-secret-hud-corner--tl" aria-hidden="true" />
            <span className="aero-secret-hud-corner aero-secret-hud-corner--tr" aria-hidden="true" />
            <span className="aero-secret-hud-corner aero-secret-hud-corner--bl" aria-hidden="true" />
            <span className="aero-secret-hud-corner aero-secret-hud-corner--br" aria-hidden="true" />
          </section>
        </div>
      )}
    </>
  );
}
