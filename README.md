# AERO — Flight Reservations

AERO is a student-team project for an **airport-counter flight reservation and booking management system**. It uses a live MySQL database, a Spring Boot API, and a React map-based frontend.

## Project links

- **Repository:** https://github.com/ATITYARAM/AERoo
- **Live frontend:** https://atityaram.github.io/AERoo/
- **Backend API:** https://aero-api-production-4ea0a17b.up.railway.app
- **Health endpoint:** https://aero-api-production-4ea0a17b.up.railway.app/api/health
- **Frontend deployment workflow:** [GitHub Pages](https://github.com/ATITYARAM/AERoo/actions/workflows/deploy.yml)
- **Backend CI workflow:** [Backend CI](https://github.com/ATITYARAM/AERoo/actions/workflows/backend-ci.yml)

> **Important:** This is a live, shared project. Read this file and `backend/README.md` before changing code, API contracts, or database-related behavior.

## Current system scope

AERO currently supports the following workflow:

1. Choose a boarding city and destination from the India map.
2. Open the flight search page.
3. Search all available future flights in the next 90 days, or select one departure date within that range.
4. Review live flight details and seat availability.
5. Enter details for 1–6 passengers.
6. Create a reservation in a database transaction.
7. View the booking confirmation and the live booking ledger.

The system is designed as a simple airport-counter reservation tool. It is **not** an airline reservation system and does not currently provide online payment, airline/GDS inventory integration, public customer accounts, or automated cancellation.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Map | Google Maps JavaScript API with vector rendering (branch II) |
| Icons | Lucide React |
| Backend | Java 21, Spring Boot 4.2, Spring MVC, JDBC |
| Database | Railway MySQL |
| Frontend hosting | GitHub Pages |
| Backend hosting | Railway |

## Repository structure

<pre>
AERoo/
├── .github/
│   └── workflows/
│       ├── deploy.yml                 # Production GitHub Pages deployment (main only)
│       ├── backend-ci.yml             # Maven verification for backend changes
│       └── branch-ii-build.yml        # Build-only check for Google Maps branch II
├── .env.example                       # Google Maps key template (no real key)
├── backend/
│   ├── src/main/java/com/aero/
│   │   ├── airports/                  # Airport and map-menu APIs
│   │   ├── bookings/                  # Booking ledger and booking transaction
│   │   ├── config/                    # CORS configuration
│   │   ├── database/                  # Additive booking-schema initializer
│   │   ├── flights/                   # Flight search and availability
│   │   └── health/                    # Application/database health endpoint
│   ├── src/main/resources/
│   │   └── application.properties     # Environment-based database config
│   ├── pom.xml
│   └── README.md                      # Backend/API reference
├── components/                        # Project diagrams and architecture images
├── public/
├── src/
│   ├── components/
│   │   ├── map/data/cityCoordinates.js # Map coordinates keyed by airport code
│   │   └── IndiaMap.jsx               # India map, city menus, upcoming flights drawer
│   ├── layout/
│   │   └── Sidebar.jsx
│   ├── pages/
│   │   ├── SearchPage.jsx
│   │   ├── ResultsPage.jsx
│   │   ├── PassengerPage.jsx
│   │   ├── ConfirmationPage.jsx
│   │   └── BookingsPage.jsx
│   ├── App.jsx                        # Frontend state, routes, API calls and workflow
│   └── styles.css
├── index.html
├── package.json
└── vite.config.js
</pre>

The map's displayed city lists come from MySQL. `cityCoordinates.js` contains only map coordinates; it is not the source of the available-city lists.

## Branch II — Google Maps renderer preview

Branch `II` is an isolated map-renderer experiment. It uses the Google Maps JavaScript API with vector rendering while retaining AERO's existing India boundary emphasis, map camera restrictions, city-selection menus, upcoming-flights drawer, and booking workflow. It does not change `main` and is not deployed to the production GitHub Pages site.

A Google Maps API key is required at runtime. Create a local `.env.local` file from `.env.example` and set `VITE_GOOGLE_MAPS_API_KEY`. Enable the Maps JavaScript API in the matching Google Cloud project. Google requires an API key and billing configuration for Maps JavaScript API usage; restrict the browser key by HTTP referrer and by API to the Maps JavaScript API. Do not commit the key. The map displays a configuration message when the variable is missing.

Use `http://localhost:5173/*` as a development HTTP-referrer restriction and `https://atityaram.github.io/*` for the deployed site, if/when this branch is approved for deployment. The dedicated `.github/workflows/branch-ii-build.yml` workflow only builds branch `II`; it does not publish the branch to GitHub Pages.

Google's current documentation: [API key setup](https://developers.google.com/maps/documentation/javascript/get-api-key), [vector rendering](https://developers.google.com/maps/documentation/javascript/map-rendering-type), and [usage and billing](https://developers.google.com/maps/documentation/javascript/usage-and-billing).

## Frontend routes

GitHub Pages is hosted under the `/AERoo/` base path. The application routes are:

| Screen | Application route | Purpose |
|---|---|---|
| India map | `/` | Select boarding and destination cities; view upcoming flights |
| Booking ledger | `/booking` | View existing booking records |
| Flight search | `/search` | Route, optional departure date and passenger count |
| Flight results | `/flights` | View matching live flights |
| Passenger details | `/passenger` | Collect passenger information |
| Confirmation | `/confirmation` | Display the created reservation |

Do not remove or rename routes without checking the navigation, browser history handling, GitHub Pages base path, and `public/404.html`.

## Flight search and 90-day booking window

The 90-day rule is enforced in both frontend and backend:

- The search page allows today through today + 90 days.
- Leaving the departure-date field blank searches the selected route across the whole 90-day window.
- Selecting a date filters the results to that exact date.
- The backend rejects a requested date outside the allowed range.
- The backend excludes departures that have already passed.
- The result includes seat availability and a `bookable` flag.
- The upcoming-flights drawer uses the same future-flight window and displays bookable flights with seats remaining.
- The booking endpoint independently checks that the selected flight is still in the future, within the 90-day window, and has sufficient capacity.

The current rule is based on the `Asia/Kolkata` business timezone. Do not implement the 90-day limit only in the frontend; API validation is required.

## Database overview

The live Railway MySQL database is shared by the team. The main tables are:

| Table | Purpose |
|---|---|
| `airports` | Airport code, airport name, user-facing city name and country |
| `boarding_available_cities` | Controls which airports appear in the map's Boarding Menu |
| `destination_available_cities` | Controls which airports appear in the map's Destination City menu |
| `flights` | Flight schedules, routes, fares, capacity and seat availability |
| `passengers` | Passenger contact details |
| `bookings` | Reservation records, reference, status, assigned seat and fare |

### Airport and city menus

The two map menus read from separate tables:

- Boarding Menu: `boarding_available_cities`
- Destination City: `destination_available_cities`

Each availability table links to `airports.airport_id` and has an `is_active` flag. The backend returns only active entries. Airport display labels should use `airports.city`; full terminal/airport descriptions belong in `airports.airport_name`. The map coordinate mapping is maintained separately by airport code.

The currently configured city codes are DEL, CCU, MAA, BOM and BLR. Always query the live database before assuming which records are active.

### Flight and booking data

The current flight model includes the route airport IDs, departure and arrival times, fare, maximum passenger seats, occupied seats, and generated `seats_available` value.

Booking records include the flight and passenger references, status, booking time, booking airport, booking reference, seat number and total amount. Check the live schema before writing SQL or changing a model; do not rely on guessed column names.

A Spring Boot startup initializer performs **additive** booking-column/index setup and legacy booking backfills. It preserves existing records, including the historical cancelled booking whose flight record is missing.

## Backend API

The full endpoint details and example request are in [backend/README.md](backend/README.md). Current endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend and MySQL health |
| GET | `/api/airports` | All airports for search selectors |
| GET | `/api/airports/boarding` | Active boarding-menu airports |
| GET | `/api/airports/destinations` | Active destination-menu airports |
| GET | `/api/flights?from=MAA&to=BOM` | Route flights over the next 90 days |
| GET | `/api/flights?from=MAA&to=BOM&date=YYYY-MM-DD` | Route flights on one date within the 90-day window |
| GET | `/api/bookings` | Booking ledger |
| POST | `/api/bookings` | Create a reservation transactionally |

The booking endpoint validates 1–6 passengers, rechecks the flight under a row lock, assigns seats, writes passenger/booking rows, updates occupied capacity and returns the booking reference. Never bypass backend validation from the frontend.

## Local development and checks

### Frontend

Requires a supported Node.js installation and npm.

**Start the frontend:** `npm install && npm run dev`

Create a production build before submitting frontend changes:

**Build the frontend:** `npm run build`

The production frontend uses the configured API base in `src/App.jsx`. The API currently allows the deployed GitHub Pages origin. Local browser testing against production may require an explicitly approved CORS origin change; do not broadly open CORS.

### Backend

Requires Java 21 and Maven.

**Verify the backend:** `cd backend && mvn --batch-mode --no-transfer-progress verify`

To run locally, provide the required datasource environment variables (`SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD`) and a port if needed. Never put credentials in source control or paste them into chat.

## Deployment

- Frontend changes are built and deployed to GitHub Pages by `.github/workflows/deploy.yml`.
- Backend changes are checked by `.github/workflows/backend-ci.yml`; the Railway service is connected to this repository's `main` branch with `/backend` as its root directory.
- Verify the relevant GitHub Actions run and Railway deployment status before saying a change is live.
- Check `/api/health` after backend deployment.
- Backend-only changes are excluded from triggering the Pages workflow; frontend changes trigger the Pages workflow.

## Team safety and change rules

Treat GitHub `main`, Railway production and the shared MySQL database as shared team resources.

1. Read the relevant component, API controller, README and current schema before editing.
2. Fetch the latest `main` and current file versions before preparing a change. For larger work, use a feature branch and pull request.
3. Make the smallest change that satisfies the task. Preserve existing UI, map behavior, navigation and working booking flows unless explicitly asked to change them.
4. Keep frontend and backend API contracts synchronized. Update both sides when a response shape or endpoint changes.
5. Validate user input in the backend as well as the frontend. Handle API errors and loading/empty states.
6. Never commit passwords, tokens, private URLs, database credentials or secret environment values.
7. Do not run `DROP`, `TRUNCATE`, destructive `DELETE`, table recreation, broad `UPDATE`, schema reset, or migration that could remove/change live data without explicit approval.
8. Do not create fake flights, passengers or bookings in the live database. Use a staging database for integration tests; ask before creating a live test booking.
9. Do not implement booking cancellation or deletion unless explicitly requested. These features are intentionally outside the current scope.
10. Do not add online payments, airline integrations, authentication, subscriptions, paid services or unnecessary infrastructure unless explicitly requested.
11. Do not force-push, rewrite shared history, or push unrelated changes to `main`.
12. After work, list changed files, explain behavior changes, report build/test results, link the commit, and distinguish verified deployments from pending deployments.

## Fresh-chat handover prompt for teammates

Copy the prompt below into a new ChatGPT conversation when asking an AI assistant to work on this repository. Also provide the repository URL and the specific task.

```text
You are helping our team maintain the existing AERO Flight Reservations project.

Repository: https://github.com/ATITYARAM/AERoo
Live frontend: https://atityaram.github.io/AERoo/
Backend API: https://aero-api-production-4ea0a17b.up.railway.app
Backend health: https://aero-api-production-4ea0a17b.up.railway.app/api/health

First read the root README.md and backend/README.md. Inspect the latest main branch and the actual files before proposing or making edits. Do not assume the repository is at an older state.

PROJECT PURPOSE
AERO is a small airport-counter flight reservation and booking management system for a student team. Frontend: React + Vite + CSS; branch II uses the Google Maps JavaScript API with vector rendering. Backend: Java 21 + Spring Boot 4.2 + JDBC. Database: Railway MySQL. Frontend hosting: GitHub Pages. Backend hosting: Railway.

CURRENT WORKING FEATURES
- India map with separate Boarding Menu and Destination City panels.
- Both city panels load active rows from their own MySQL tables:
  boarding_available_cities and destination_available_cities.
- Airport names/codes/city labels come from the airports table; map coordinates are separately keyed by airport code.
- Collapsible Upcoming Flights drawer shows future bookable flights with seats available in the next 90 days.
- Book a flight opens the search page.
- Leaving departure date blank searches all flights on the selected route within the next 90 days.
- Selecting a departure date filters to that date; the picker limits dates to today through 90 days ahead.
- Live flight results show fare and seat availability.
- Passenger form supports 1–6 passengers.
- Booking creation validates flight time and capacity in the backend, assigns seats, stores the reservation transactionally, and returns a booking reference.
- Confirmation screen displays the saved booking.
- Booking page displays the live database booking ledger.

MAIN FRONTEND FILES
- src/App.jsx: application state, routes, API calls, 90-day date window, search and booking flow.
- src/components/IndiaMap.jsx: Google Maps vector map, India boundary, city menus and upcoming-flight drawer (branch II).
- src/components/map/data/cityCoordinates.js: map coordinate lookup only.
- src/pages/SearchPage.jsx
- src/pages/ResultsPage.jsx
- src/pages/PassengerPage.jsx
- src/pages/ConfirmationPage.jsx
- src/pages/BookingsPage.jsx
- src/layout/Sidebar.jsx
- .env.example: placeholder for the Google Maps browser API key; never put a real key here.
- src/styles.css

BACKEND FILES
- backend/src/main/java/com/aero/airports/AirportsController.java
- backend/src/main/java/com/aero/flights/FlightsController.java
- backend/src/main/java/com/aero/bookings/BookingsController.java
- backend/src/main/java/com/aero/health/HealthController.java
- backend/src/main/java/com/aero/database/BookingSchemaInitializer.java
- backend/src/main/java/com/aero/config/WebConfig.java
- backend/src/main/resources/application.properties

IMPORTANT API CONTRACTS
- GET /api/health
- GET /api/airports
- GET /api/airports/boarding
- GET /api/airports/destinations
- GET /api/flights?from=MAA&to=BOM (all future route flights in the next 90 days)
- GET /api/flights?from=MAA&to=BOM&date=YYYY-MM-DD (one date within the 90-day window)
- GET /api/bookings
- POST /api/bookings with {"flightId": number, "passengers":[{"fullName":"...","email":"...","phone":"..."}]}

DATABASE TABLES
airports, boarding_available_cities, destination_available_cities, flights, passengers, bookings.
The two city-list tables reference airports by airport_id and have is_active. The airport master table stores airport_code, airport_name, city and country. Flight rows include route, schedule, fare and seat capacity/availability fields. Booking rows include booking_reference, flight_id, passenger_id, status, booked_at, booking_airport_id, seat_number and total_amount. These are summaries, not permission to assume exact types or constraints; inspect the actual schema before writing SQL.

HARD GUARDRAILS
- This is a live shared production database. Never DROP, TRUNCATE, reset, recreate tables, or run destructive/broad UPDATE/DELETE statements without the user's explicit approval.
- Never create fake production flights, passengers, or bookings. Do not test a live booking by inserting an unwanted record. Use staging or request approval first.
- Do not implement cancellation or deletion. They are intentionally excluded.
- Do not modify existing production schedules or booking records unless the user explicitly asks.
- Never commit or expose passwords, API keys, tokens, Railway variables, private credentials or connection strings.
- Do not expose Railway root credentials. Use individual least-privilege database users.
- Keep the project affordable and simple. Do not add payment processing, airline/GDS integrations, accounts/authentication, subscriptions or infrastructure without an explicit request.
- Preserve the current UI, map camera behavior, city panels, responsive behavior, routes and booking workflow unless the task requires a change.
- Do not invent data, endpoints, columns, deployment success or test results.
- Do not force-push or rewrite main. Prefer a feature branch and pull request for multi-file changes.

WORKING METHOD
1. Restate the task briefly and inspect the current implementation and relevant database/API contracts.
2. Identify the smallest safe set of changes. Explain any risk before touching live data or infrastructure.
3. Implement only the requested work; avoid unrelated refactors and dependencies.
4. Keep frontend and backend contracts aligned.
5. Run npm run build for frontend changes and (cd backend && mvn --batch-mode --no-transfer-progress verify) for backend changes.
6. Review the diff for accidental changes, secrets, destructive SQL, and regressions.
7. Verify GitHub Actions and Railway deployment status before claiming that changes are live.
8. Report changed files, solved issues, tests/builds and their actual results, commit/PR, deployment state, and any remaining manual verification.

CURRENT TASK FROM THE TEAMMATE:
[Replace this line with the exact task. Include screenshots or error logs when useful.]

Do not begin broad changes until you understand the affected files and existing behavior. Make safe, focused, verifiable changes.
```

## Current known boundaries

- Cancellation and deletion are not implemented.
- No online payment is collected by AERO.
- No external airline inventory is queried or reserved.
- A successful CI build does not by itself prove a complete live booking transaction. Any end-to-end booking test must use staging or be explicitly approved for production.
