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

            <header className="aero-secret-hud-header">
              <div className="aero-secret-hud-brand">
                <div className="aero-secret-hud-emblem"><Plane size={19} strokeWidth={1.7} /></div>
                <div>
                  <span className="aero-secret-hud-eyebrow">AERO // PRIVATE INTERFACE</span>
                  <h2 id="aero-secret-hud-title">FLIGHT DECK</h2>
                </div>
              </div>

              <div className="aero-secret-hud-header-right">
                <span className="aero-secret-hud-access"><span className="aero-secret-hud-pulse" />LOCAL ACCESS</span>
                <button className="aero-secret-hud-close" type="button" onClick={() => setOpen(false)} aria-label="Close Flight Deck" title="Close (Esc)">
                  <X size={18} />
                </button>
              </div>
            </header>

            <div className="aero-secret-hud-rule" />

            <div className="aero-secret-hud-overview">
              <div className="aero-secret-hud-intro">
                <span className="aero-secret-hud-eyebrow">COMMAND INTERFACE / 001</span>
                <h3>Systems at your<br /><em>command.</em></h3>
                <p>Quick access to AERO flight operations.</p>
              </div>

              <div className="aero-secret-hud-clock">
                <span className="aero-secret-hud-eyebrow">INDIA STANDARD TIME</span>
                <strong>{formatClock(now)}</strong>
                <span>{formatDate(now)}</span>
                <div className="aero-secret-hud-clock-line"><span /></div>
              </div>
            </div>

            <div className="aero-secret-hud-section-heading">
              <span>QUICK DEPLOY</span>
              <span>SELECT A MODULE <ArrowUpRight size={12} /></span>
            </div>

            <div className="aero-secret-hud-actions">
              {QUICK_ACTIONS.map((action) => {
                const Icon = action.icon;
                const active = currentPage === action.page;
                return (
                  <button className={\`aero-secret-hud-action \${active ? 'is-active' : ''}\`} type="button" key={action.page} onClick={() => navigate(action.page)}>
                    <span className="aero-secret-hud-action-code">{action.code}</span>
                    <span className="aero-secret-hud-action-icon"><Icon size={19} strokeWidth={1.7} /></span>
                    <span className="aero-secret-hud-action-copy"><strong>{action.title}</strong><small>{action.description}</small></span>
                    <ArrowUpRight className="aero-secret-hud-action-arrow" size={16} />
                    {active && <span className="aero-secret-hud-action-active">CURRENT</span>}
                  </button>
                );
              })}
            </div>

            <footer className="aero-secret-hud-footer">
              <div className="aero-secret-hud-footer-status">
                <ShieldCheck size={15} />
                <span>INTERFACE READY</span><i />
                <span>MODULE: {MODULE_NAMES[currentPage] || 'AERO'}</span>
              </div>
              <div className="aero-secret-hud-keys">
                <span><kbd>CTRL</kbd><b>+</b><kbd>SHIFT</kbd><b>+</b><kbd>U</kbd></span>
                <small>TOGGLE HUD</small>
                <span className="aero-secret-hud-esc">ESC TO CLOSE</span>
              </div>
            </footer>
            <div className="aero-secret-hud-scanline" aria-hidden="true" />
          </section>
        </div>
      )}
    </>
  );
}
