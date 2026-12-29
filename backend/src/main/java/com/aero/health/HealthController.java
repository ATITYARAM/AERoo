package com.aero.health;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class HealthController {

    private final JdbcTemplate jdbc;

    public HealthController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        Map<String, String> result = new LinkedHashMap<>();
        result.put("application", "AERO");
        result.put("status", "UP");
        result.put("message", "AERO backend is running");
        try {
            jdbc.queryForObject("SELECT 1", Integer.class);
            result.put("database", "UP");
            result.put("databaseMessage", "MySQL connection is healthy");
            return ResponseEntity.ok(result);
        } catch (RuntimeException exception) {
            result.put("status", "DOWN");
            result.put("database", "DOWN");
            result.put("databaseMessage", "MySQL connection is unavailable");
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(result);
        }
    }
}
