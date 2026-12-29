package com.aero.flights;

import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/flights")
public class FlightsController {

    private static final ZoneId BUSINESS_ZONE = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");
    private final JdbcTemplate jdbc;

    public FlightsController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public List<Map<String, Object>> getFlights(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String date) {

        StringBuilder sql = new StringBuilder("""
                SELECT
                    f.flight_id,
                    f.flight_no,
                    f.airline,
                    f.from_airport_id,
                    f.to_airport_id,
                    origin.airport_code AS from_airport_code,
                    origin.city AS from_city,
                    destination.airport_code AS to_airport_code,
                    destination.city AS to_city,
                    f.departure_time,
                    f.arrival_time,
                    f.price,
                    f.max_passenger_seats,
                    f.occupied_seats,
                    f.seats_available
                FROM flights f
                INNER JOIN airports origin ON origin.airport_id = f.from_airport_id
                INNER JOIN airports destination ON destination.airport_id = f.to_airport_id
                WHERE 1 = 1
                """);
        List<Object> parameters = new ArrayList<>();
        LocalDate today = LocalDate.now(BUSINESS_ZONE);
        LocalDate lastBookableDate = today.plusDays(90);

        sql.append(" AND f.departure_time > ?");
        parameters.add(LocalDateTime.now(BUSINESS_ZONE));

        if (from != null && !from.isBlank()) {
            sql.append(" AND origin.airport_code = ?");
            parameters.add(from.trim().toUpperCase());
        }
        if (to != null && !to.isBlank()) {
            sql.append(" AND destination.airport_code = ?");
            parameters.add(to.trim().toUpperCase());
        }
        if (date != null && !date.isBlank()) {
            LocalDate selectedDate;
            try {
                selectedDate = LocalDate.parse(date.trim());
            } catch (DateTimeParseException exception) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Departure date must use YYYY-MM-DD format.");
            }
            if (selectedDate.isBefore(today) || selectedDate.isAfter(lastBookableDate)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Departure date must be within the next 90 days.");
            }
            sql.append(" AND DATE(f.departure_time) = ?");
            parameters.add(selectedDate);
        } else {
            sql.append(" AND DATE(f.departure_time) BETWEEN ? AND ?");
            parameters.add(today);
            parameters.add(lastBookableDate);
        }
        sql.append(" ORDER BY f.departure_time, f.flight_id");

        List<Map<String, Object>> rows = jdbc.queryForList(sql.toString(), parameters.toArray());
        LocalDateTime now = LocalDateTime.now(BUSINESS_ZONE);
        for (Map<String, Object> row : rows) {
            row.put("departure_time", formatDateTime(row.get("departure_time")));
            row.put("arrival_time", formatDateTime(row.get("arrival_time")));
            int available = ((Number) row.get("seats_available")).intValue();
            String departure = String.valueOf(row.get("departure_time"));
            LocalDateTime departureTime = LocalDateTime.parse(departure, DATE_TIME);
            row.put("bookable", departureTime.isAfter(now) && available > 0);
        }
        return rows;
    }

    private String formatDateTime(Object value) {
        if (value instanceof Timestamp timestamp) {
            return timestamp.toLocalDateTime().format(DATE_TIME);
        }
        if (value instanceof LocalDateTime dateTime) {
            return dateTime.format(DATE_TIME);
        }
        return String.valueOf(value);
    }
}
