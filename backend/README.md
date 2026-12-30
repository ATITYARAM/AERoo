# AERO Backend

Spring Boot REST API for the AERO Flight Reservation System.

## Stack

- Java 21
- Spring Boot 4.2
- Spring MVC and JDBC
- MySQL 9
- Hosted on Railway; service root directory: `/backend`

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Application and MySQL connectivity |
| GET | `/api/airports` | All airport master records |
| GET | `/api/airports/boarding` | Active cities in `boarding_available_cities` |
| GET | `/api/airports/destinations` | Active cities in `destination_available_cities` |
| GET | `/api/flights?from=MAA&to=BOM` | Future route flights within the next 90 days |
| GET | `/api/flights?from=MAA&to=BOM&date=2027-01-30` | Flights on the selected date (must be within the next 90 days) |
| GET | `/api/bookings` | Booking ledger with flight, airport, passenger, seat and fare details |
| POST | `/api/bookings` | Transactional booking creation for 1–6 passengers |

### Flight search behavior

All dates are evaluated in the `Asia/Kolkata` business timezone.

- With no `date` parameter, the API returns records whose departure date is today through today + 90 days, for the requested route if `from` and `to` are supplied.
- With a `date` parameter, the API validates that date is in the same range and returns flights for that exact date.
- Departures whose departure time has passed are marked not bookable.
- The response includes live `seats_available` and a `bookable` flag. The frontend further checks that enough seats exist for the selected passenger count.
- A route should use two different airport codes.

Example requests:

```http
GET /api/flights?from=MAA&to=BOM
GET /api/flights?from=MAA&to=BOM&date=2027-01-30
```

### Airport menu behavior

The map's Boarding Menu and Destination City menu intentionally use separate source tables:

- `GET /api/airports/boarding` reads active airport rows from `boarding_available_cities`.
- `GET /api/airports/destinations` reads active airport rows from `destination_available_cities`.

Both endpoints join to `airports` and return airport ID, code, airport name, city and country. Set `is_active` to control whether a record appears. User-facing city labels come from `airports.city`; the full airport description belongs in `airports.airport_name`.

### Booking request

`POST /api/bookings` accepts:

```json
{
  "flightId": 97,
  "passengers": [
    {
      "fullName": "Passenger Name",
      "email": "passenger@example.com",
      "phone": "9876543210"
    }
  ]
}
```

The backend:

1. Validates the flight ID and 1–6 passenger records.
2. Locks and reloads the selected flight row.
3. Rejects flights that have departed, are outside the 90-day booking window, or lack sufficient capacity.
4. Assigns available seat numbers.
5. Creates or updates passenger records and inserts booking records.
6. Assigns a booking reference and updates occupied seats.
7. Commits these operations in one transaction and returns the confirmation payload.

MySQL calculates `seats_available` from the configured capacity and occupied-seat count. The backend is the authority for booking validation; do not rely only on frontend checks.

## Database tables

The API works with these main tables:

- `airports`
- `boarding_available_cities`
- `destination_available_cities`
- `flights`
- `passengers`
- `bookings`

Inspect the live database schema before changing SQL or assuming column types/constraints. The two availability tables reference `airports.airport_id` and include an `is_active` flag.

## Startup schema initializer

`BookingSchemaInitializer` performs additive setup for nullable booking detail columns and indexes, backfills legacy booking references and seats, fills missing fare snapshots, and reconciles occupied seats from active (`Booked` / `Confirmed`) booking records.

It is designed to retain existing booking data. It preserves the historical cancelled booking with a missing flight reference rather than deleting it. Review this initializer carefully before modifying it; any startup migration affects the live database.

## Configuration

Railway supplies these environment variables:

- `PORT`
- `SPRING_DATASOURCE_URL`
- `SPRING_DATASOURCE_USERNAME`
- `SPRING_DATASOURCE_PASSWORD`

No credentials belong in this repository. Never log, print, paste into chat, or commit secret variable values.

CORS currently allows the deployed GitHub Pages origin. Do not broaden production CORS unnecessarily.

## Build and run

Build and verify with Java 21 and Maven:

```bash
mvn --batch-mode --no-transfer-progress verify
```

For local execution, provide the datasource environment variables securely and run:

```bash
mvn spring-boot:run
```

## Deployment

- GitHub Actions runs backend CI for changes under `backend/**`.
- Railway deploys the backend service from this repository's `main` branch with `/backend` as its root directory.
- Verify the Railway deployment and `GET /api/health` before claiming a backend change is live.

## Scope and safety

- This is an airport-counter reservation tool, not an airline/GDS integration.
- Online payment is not implemented.
- Cancellation and deletion endpoints are intentionally not implemented.
- Never run destructive SQL, reset tables, delete bookings, alter live schedules, or insert fake production data without explicit approval.
- Do not run a production booking test unless the user explicitly approves creating a real record. Prefer a staging database.
