package com.aero.admin;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Read-only data feed for the private AERO HUD.
 * Passenger contact details are deliberately excluded from this display API.
 */
@RestController
@RequestMapping("/api/admin")
public class AdminRecordsController {

    private final JdbcTemplate jdbc;

    public AdminRecordsController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/records")
    public Map<String, List<Map<String, Object>>> getRecords() {
        Map<String, List<Map<String, Object>>> records = new LinkedHashMap<>();
        records.put("airports", jdbc.queryForList(
                "SELECT * FROM airports ORDER BY airport_id"));
        records.put("boarding_available_cities", jdbc.queryForList(
                "SELECT * FROM boarding_available_cities ORDER BY airport_id"));
        records.put("destination_available_cities", jdbc.queryForList(
                "SELECT * FROM destination_available_cities ORDER BY airport_id"));
        records.put("flights", jdbc.queryForList(
                "SELECT * FROM flights ORDER BY flight_id"));
        records.put("passengers", jdbc.queryForList(
                "SELECT passenger_id, full_name FROM passengers ORDER BY passenger_id"));
        records.put("bookings", jdbc.queryForList(
                "SELECT * FROM bookings ORDER BY booking_id"));
        return records;
    }
}
