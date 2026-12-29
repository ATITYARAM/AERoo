# AERO Backend

Spring Boot REST API for the AERO Flight Reservation System.

## Stack

- Java 21
- Spring Boot 4.2
- Spring MVC and JDBC
- MySQL 9

## API

- `GET /api/health` — application and MySQL connectivity.
- `GET /api/airports` — live airport records.
- `GET /api/flights?from=MAA&to=BOM&date=2026-12-29` — live flights and generated seat availability.
- `GET /api/bookings` — booking ledger with flight, airport, passenger name, reference, seat and fare.
- `POST /api/bookings` — transactional booking creation for 1–6 passengers.

Example booking request:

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

The backend checks flight departure and capacity while holding a row lock, allocates seats, saves passenger and booking rows, and updates `occupied_seats` in one transaction. MySQL calculates `seats_available`.

On startup, an additive schema initializer creates missing nullable booking detail columns, backfills existing booking references and active seats, and reconciles occupied counts from `Booked` / `Confirmed` bookings. It does not delete booking, flight, airport or passenger records. The existing orphaned cancelled booking is preserved and appears with unavailable flight details.

Cancellation and deletion endpoints are intentionally not implemented.

## Configuration

Railway supplies `PORT`, `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD` through service variables. No credentials belong in this repository.
