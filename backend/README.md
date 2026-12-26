# AERO Backend

Spring Boot REST API for the AERO Flight Reservation System.

## Stack

- Java 21
- Spring Boot 4.2.0
- Maven
- Spring MVC
- Spring Boot Actuator

## API

### Health check

`GET /api/health`

Example response:

```json
{
  "application": "AERO",
  "status": "UP",
  "message": "AERO backend is running"
}
```

## Configuration

The server listens on the port provided by the hosting platform, or port 8080 when running locally.

The API currently allows browser requests from the AERO GitHub Pages origin:
`https://atityaram.github.io`

Database integration will be added in a later step. No database credentials belong in this repository.
