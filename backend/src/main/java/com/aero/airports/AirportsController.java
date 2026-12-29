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

    @GetMapping
    public List<Map<String, Object>> getAirports() {
        return jdbc.queryForList("""
                SELECT airport_id, airport_code, airport_name, city, country
                FROM airports
                ORDER BY city, airport_code
                """);
    }
}
