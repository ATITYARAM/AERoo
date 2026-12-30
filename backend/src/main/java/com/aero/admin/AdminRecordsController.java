package com.aero.admin;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * Read-only data feed and guarded record deletion for the private AERO HUD.
 * Passenger contact details are deliberately excluded from the display API.
 */
@RestController
@RequestMapping("/api/admin")
public class AdminRecordsController {

    private final JdbcTemplate jdbc;
    private final String adminKey;

    public AdminRecordsController(JdbcTemplate jdbc, @Value("${AERO_ADMIN_KEY:}") String adminKey) {
        this.jdbc = jdbc;
        this.adminKey = adminKey;
    }

    @GetMapping("/records")
    public Map<String, List<Map<String, Object>>> getRecords() {
        Map<String, List<Map<String, Object>>> records = new LinkedHashMap<>();
        records.put("airports", jdbc.queryForList("SELECT * FROM airports ORDER BY airport_id"));
        records.put("boarding_available_cities", jdbc.queryForList(
                "SELECT * FROM boarding_available_cities ORDER BY airport_id"));
        records.put("destination_available_cities", jdbc.queryForList(
                "SELECT * FROM destination_available_cities ORDER BY airport_id"));
        records.put("flights", jdbc.queryForList("SELECT * FROM flights ORDER BY flight_id"));
        records.put("passengers", jdbc.queryForList(
                "SELECT passenger_id, full_name FROM passengers ORDER BY passenger_id"));
        records.put("bookings", jdbc.queryForList("SELECT * FROM bookings ORDER BY booking_id"));
        return records;
    }

    @DeleteMapping("/records/{table}/{id}")
    @Transactional
    public Map<String, Object> deleteRecord(
            @PathVariable String table,
            @PathVariable long id,
            @RequestHeader(value = "X-AERO-ADMIN-KEY", required = false) String suppliedKey) {

        requireAdminKey(suppliedKey);
        if (id <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A valid record ID is required.");
        }

        int deleted;
        switch (table) {
            case "bookings" -> {
                List<Map<String, Object>> rows = jdbc.queryForList(
                        "SELECT flight_id, status FROM bookings WHERE booking_id = ? FOR UPDATE", id);
                if (rows.isEmpty()) {
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking record was not found.");
                }
                Map<String, Object> booking = rows.get(0);
                Object flightId = booking.get("flight_id");
                String status = String.valueOf(booking.get("status"));
                deleted = jdbc.update("DELETE FROM bookings WHERE booking_id = ?", id);
                if (deleted == 1 && flightId != null
                        && ("booked".equalsIgnoreCase(status) || "confirmed".equalsIgnoreCase(status))) {
                    jdbc.update("""
                            UPDATE flights
                            SET occupied_seats = GREATEST(occupied_seats - 1, 0)
                            WHERE flight_id = ?
                            """, flightId);
                }
            }
            case "flights" -> {
                ensureNoReferences("SELECT COUNT(*) FROM bookings WHERE flight_id = ?", id,
                        "This flight has booking records. Delete its bookings first.");
                deleted = jdbc.update("DELETE FROM flights WHERE flight_id = ?", id);
            }
            case "passengers" -> {
                ensureNoReferences("SELECT COUNT(*) FROM bookings WHERE passenger_id = ?", id,
                        "This passenger is linked to bookings. Delete those bookings first.");
                deleted = jdbc.update("DELETE FROM passengers WHERE passenger_id = ?", id);
            }
            case "airports" -> {
                ensureNoReferences("""
                        SELECT
                            (SELECT COUNT(*) FROM flights WHERE from_airport_id = ? OR to_airport_id = ?)
                            + (SELECT COUNT(*) FROM boarding_available_cities WHERE airport_id = ?)
                            + (SELECT COUNT(*) FROM destination_available_cities WHERE airport_id = ?)
                        """, new Object[]{id, id, id, id},
                        "This airport is referenced by flights or city-availability records. Remove those references first.");
                deleted = jdbc.update("DELETE FROM airports WHERE airport_id = ?", id);
            }
            case "boarding_available_cities" ->
                    deleted = jdbc.update("DELETE FROM boarding_available_cities WHERE airport_id = ?", id);
            case "destination_available_cities" ->
                    deleted = jdbc.update("DELETE FROM destination_available_cities WHERE airport_id = ?", id);
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This table cannot be modified.");
        }

        if (deleted == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Record was not found or was already deleted.");
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", true);
        result.put("table", table);
        result.put("id", id);
        result.put("message", "Record deleted successfully.");
        return result;
    }

    private void requireAdminKey(String suppliedKey) {
        if (adminKey == null || adminKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "AERO admin deletion is not configured. Set AERO_ADMIN_KEY in Railway.");
        }
        byte[] expected = adminKey.getBytes(StandardCharsets.UTF_8);
        byte[] actual = (suppliedKey == null ? "" : suppliedKey).getBytes(StandardCharsets.UTF_8);
        if (!MessageDigest.isEqual(expected, actual)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid AERO admin key.");
        }
    }

    private void ensureNoReferences(String sql, long id, String message) {
        Integer count = jdbc.queryForObject(sql, Integer.class, id);
        ensureZeroReferences(count, message);
    }

    private void ensureNoReferences(String sql, Object[] parameters, String message) {
        Integer count = jdbc.queryForObject(sql, Integer.class, parameters);
        ensureZeroReferences(count, message);
    }

    private void ensureZeroReferences(Integer count, String message) {
        if (count != null && count > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, message);
        }
    }
}
