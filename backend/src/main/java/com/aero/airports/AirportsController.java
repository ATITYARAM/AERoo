package com.aero.airports;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/airports")
public class AirportsController {

    private final JdbcTemplate jdbc;

    public AirportsController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/boarding")
    public List<Map<String, Object>> getBoardingCities() {
        return jdbc.queryForList("""
                SELECT a.airport_id, a.airport_code, a.airport_name, a.city, a.country
                FROM boarding_available_cities b
                INNER JOIN airports a ON a.airport_id = b.airport_id
                WHERE b.is_active = TRUE
                ORDER BY a.city, a.airport_code
                """);
    }

    @GetMapping("/destinations")
    public List<Map<String, Object>> getDestinationCities() {
        return jdbc.queryForList("""
                SELECT a.airport_id, a.airport_code, a.airport_name, a.city, a.country
                FROM destination_available_cities d
                INNER JOIN airports a ON a.airport_id = d.airport_id
                WHERE d.is_active = TRUE
                ORDER BY a.city, a.airport_code
                """);
    }

    @GetMapping
    public List<Map<String, Object>> getAirports() {
        return jdbc.queryForList("""
                SELECT airport_id, airport_code, airport_name, city, country
                FROM airports
                ORDER BY city, airport_code
                """);
    }
}
