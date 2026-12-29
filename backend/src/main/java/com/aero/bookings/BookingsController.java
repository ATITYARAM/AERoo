package com.aero.bookings;

import java.math.BigDecimal;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/bookings")
public class BookingsController {

    private static final ZoneId BUSINESS_ZONE = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");
    private static final String ACTIVE_STATUS_SQL =
            "LOWER(COALESCE(status, '')) IN ('booked', 'confirmed')";
    private static final String SEAT_COLUMNS = "ABCDEF";

    private final JdbcTemplate jdbc;

    public BookingsController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public List<Map<String, Object>> getBookings() {
        return jdbc.queryForList("""
                SELECT
                    b.booking_id,
                    COALESCE(b.booking_reference, CONCAT('AE', LPAD(b.booking_id, 8, '0'))) AS booking_reference,
                    b.status,
                    b.booked_at,
                    b.flight_id,
                    f.flight_no,
                    f.airline,
                    origin.airport_code AS from_airport_code,
                    origin.city AS from_city,
                    destination.airport_code AS to_airport_code,
                    destination.city AS to_city,
                    p.full_name AS passenger_name,
                    b.seat_number,
                    b.total_amount
                FROM bookings b
                LEFT JOIN flights f ON f.flight_id = b.flight_id
                LEFT JOIN airports origin ON origin.airport_id = f.from_airport_id
                LEFT JOIN airports destination ON destination.airport_id = f.to_airport_id
                LEFT JOIN passengers p ON p.passenger_id = b.passenger_id
                ORDER BY b.booked_at DESC, b.booking_id DESC
                """);
    }

    @PostMapping
    @Transactional
    public Map<String, Object> createBooking(@RequestBody CreateBookingRequest request) {
        if (request == null || request.flightId() == null || request.flightId() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select a valid flight.");
        }
        if (request.passengers() == null || request.passengers().isEmpty() || request.passengers().size() > 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A booking must contain between 1 and 6 passengers.");
        }
        for (PassengerInput passenger : request.passengers()) {
            validatePassenger(passenger);
        }

        FlightRow flight = loadFlightForUpdate(request.flightId());
        if (flight == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "The selected flight no longer exists.");
        }
        LocalDateTime now = LocalDateTime.now(BUSINESS_ZONE);
        LocalDate today = LocalDate.now(BUSINESS_ZONE);
        if (!flight.departureTime().isAfter(now)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This flight has already departed and cannot be booked.");
        }
        if (flight.departureTime().toLocalDate().isAfter(today.plusDays(90))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This flight is outside AERO's 90-day booking window.");
        }
        int passengerCount = request.passengers().size();
        if (flight.seatsAvailable() < passengerCount) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Not enough seats are available for the selected passengers.");
        }

        Set<String> takenSeats = new HashSet<>(jdbc.query(
                "SELECT seat_number FROM bookings WHERE flight_id = ? AND seat_number IS NOT NULL AND "
                        + ACTIVE_STATUS_SQL,
                (rs, rowNum) -> rs.getString(1), flight.flightId()));
        List<String> assignedSeats = new ArrayList<>();
        for (int i = 0; i < passengerCount; i++) {
            String seat = findSeat(flight.maxSeats(), takenSeats);
            if (seat == null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "No assignable seat remains on this flight.");
            }
            assignedSeats.add(seat);
            takenSeats.add(seat);
        }

        List<Map<String, Object>> passengerResults = new ArrayList<>();
        List<Integer> bookingIds = new ArrayList<>();
        BigDecimal unitFare = flight.price();

        for (int i = 0; i < passengerCount; i++) {
            PassengerInput passenger = request.passengers().get(i);
            int passengerId = savePassenger(passenger);
            String seat = assignedSeats.get(i);
            int bookingId = insertBooking(flight, passengerId, seat, unitFare);
            bookingIds.add(bookingId);

            Map<String, Object> passengerResult = new LinkedHashMap<>();
            passengerResult.put("passengerId", passengerId);
            passengerResult.put("fullName", passenger.fullName().trim());
            passengerResult.put("seatNumber", seat);
            passengerResults.add(passengerResult);
        }

        String bookingReference = "AE" + String.format(Locale.ROOT, "%08d", bookingIds.get(0));
        for (Integer bookingId : bookingIds) {
            jdbc.update("UPDATE bookings SET booking_reference = ? WHERE booking_id = ?",
                    bookingReference, bookingId);
        }

        int updated = jdbc.update("""
                UPDATE flights
                SET occupied_seats = occupied_seats + ?
                WHERE flight_id = ?
                  AND occupied_seats + ? <= max_passenger_seats
                """, passengerCount, flight.flightId(), passengerCount);
        if (updated != 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Seat capacity changed while this booking was being processed. Please search again.");
        }

        Map<String, Object> flightResult = new LinkedHashMap<>();
        flightResult.put("flightId", flight.flightId());
        flightResult.put("flightNo", flight.flightNo());
        flightResult.put("airline", flight.airline());
        flightResult.put("fromAirportCode", flight.fromCode());
        flightResult.put("fromCity", flight.fromCity());
        flightResult.put("toAirportCode", flight.toCode());
        flightResult.put("toCity", flight.toCity());
        flightResult.put("departureTime", flight.departureTime().format(DATE_TIME));
        flightResult.put("arrivalTime", flight.arrivalTime().format(DATE_TIME));
        flightResult.put("pricePerPassenger", unitFare);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("bookingReference", bookingReference);
        result.put("bookingIds", bookingIds);
        result.put("bookedAt", now.format(DATE_TIME));
        result.put("status", "Booked");
        result.put("flight", flightResult);
        result.put("passengers", passengerResults);
        result.put("passengerCount", passengerCount);
        result.put("totalAmount", unitFare.multiply(BigDecimal.valueOf(passengerCount)));
        result.put("seatsAvailable", flight.seatsAvailable() - passengerCount);
        return result;
    }

    private FlightRow loadFlightForUpdate(int flightId) {
        return jdbc.query("""
                SELECT
                    f.flight_id, f.flight_no, f.airline,
                    f.from_airport_id, origin.airport_code, origin.city,
                    destination.airport_code, destination.city,
                    f.departure_time, f.arrival_time, f.price,
                    f.max_passenger_seats, f.seats_available
                FROM flights f
                INNER JOIN airports origin ON origin.airport_id = f.from_airport_id
                INNER JOIN airports destination ON destination.airport_id = f.to_airport_id
                WHERE f.flight_id = ?
                FOR UPDATE
                """, rs -> {
            if (!rs.next()) {
                return null;
            }
            return new FlightRow(
                    rs.getInt(1), rs.getString(2), rs.getString(3),
                    rs.getInt(4), rs.getString(5), rs.getString(6),
                    rs.getString(7), rs.getString(8),
                    rs.getTimestamp(9).toLocalDateTime(),
                    rs.getTimestamp(10).toLocalDateTime(),
                    rs.getBigDecimal(11), rs.getInt(12), rs.getInt(13));
        }, flightId);
    }

    private void validatePassenger(PassengerInput passenger) {
        if (passenger == null
                || passenger.fullName() == null || passenger.fullName().isBlank()
                || passenger.fullName().length() > 100
                || passenger.email() == null || passenger.email().isBlank()
                || passenger.email().length() > 100 || !passenger.email().contains("@")
                || passenger.phone() == null || passenger.phone().isBlank()
                || passenger.phone().length() > 15) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Enter a valid name, email address, and phone number for every passenger.");
        }
    }

    private int savePassenger(PassengerInput passenger) {
        List<Integer> existing = jdbc.query("""
                SELECT passenger_id
                FROM passengers
                WHERE LOWER(email) = LOWER(?)
                ORDER BY passenger_id
                LIMIT 1
                FOR UPDATE
                """, (rs, rowNum) -> rs.getInt(1), passenger.email().trim());

        if (!existing.isEmpty()) {
            int passengerId = existing.get(0);
            jdbc.update("UPDATE passengers SET full_name = ?, phone = ? WHERE passenger_id = ?",
                    passenger.fullName().trim(), passenger.phone().trim(), passengerId);
            return passengerId;
        }

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            PreparedStatement statement = connection.prepareStatement(
                    "INSERT INTO passengers (full_name, email, phone) VALUES (?, ?, ?)",
                    Statement.RETURN_GENERATED_KEYS);
            statement.setString(1, passenger.fullName().trim());
            statement.setString(2, passenger.email().trim());
            statement.setString(3, passenger.phone().trim());
            return statement;
        }, keyHolder);

        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("Passenger could not be saved.");
        }
        return key.intValue();
    }

    private int insertBooking(FlightRow flight, int passengerId, String seat, BigDecimal fare) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            PreparedStatement statement = connection.prepareStatement("""
                    INSERT INTO bookings
                        (flight_id, passenger_id, status, booking_airport_id, seat_number, total_amount)
                    VALUES (?, ?, 'Booked', ?, ?, ?)
                    """, Statement.RETURN_GENERATED_KEYS);
            statement.setInt(1, flight.flightId());
            statement.setInt(2, passengerId);
            statement.setInt(3, flight.fromAirportId());
            statement.setString(4, seat);
            statement.setBigDecimal(5, fare);
            return statement;
        }, keyHolder);

        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("Booking could not be saved.");
        }
        return key.intValue();
    }

    private String findSeat(int capacity, Set<String> taken) {
        for (int index = 0; index < capacity; index++) {
            String seat = (index / SEAT_COLUMNS.length() + 1)
                    + String.valueOf(SEAT_COLUMNS.charAt(index % SEAT_COLUMNS.length()));
            if (!taken.contains(seat)) {
                return seat;
            }
        }
        return null;
    }

    private record FlightRow(
            int flightId,
            String flightNo,
            String airline,
            int fromAirportId,
            String fromCode,
            String fromCity,
            String toCode,
            String toCity,
            LocalDateTime departureTime,
            LocalDateTime arrivalTime,
            BigDecimal price,
            int maxSeats,
            int seatsAvailable) {
    }

    public record CreateBookingRequest(Integer flightId, List<PassengerInput> passengers) {
    }

    public record PassengerInput(String fullName, String email, String phone) {
    }
}
