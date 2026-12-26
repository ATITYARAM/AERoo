# AERO — Flight Reservations

A minimal dark-themed React frontend wireframe for a flight reservation system.

## Screens

1. **Flight search** — origin, destination, departure date, passenger count, one-way / round-trip selector.
2. **Flight results** — sample flight cards, schedule, duration, fare and seat count.
3. **Passenger details** — passenger form, illustrative seat selection and booking summary.
4. **Booking confirmation** — generated demo PNR and ticket summary.
5. **My bookings** — view reservations created during the current browser session.

## Stack

- React
- Vite
- Lucide React
- CSS

## Run locally

```bash
npm install
npm run dev
```

Create a production build:

```bash
npm run build
npm run preview
```

## Notes

- This is a frontend-only wireframe with in-memory sample data.
- No real airline inventory, authentication, payment processing, or ticket issuance is connected.
- Bookings are stored in React state and reset when the page reloads.
- The next implementation stage can connect the UI to Spring Boot REST APIs and MySQL.


The landing screen presents a full-viewport 3D India map beside the persistent navigation sidebar.
