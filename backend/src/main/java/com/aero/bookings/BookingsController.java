package com.aero.bookings;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/bookings")
public class BookingsController {

    private static final Set<String> PRIVATE_COLUMNS = Set.of(
            "passenger_id", "full_name", "name", "email", "phone",
            "date_of_birth", "dob", "address", "passport_number"
    );

    private final JdbcTemplate jdbcTemplate;

    public BookingsController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public List<Map<String, Object>> getBookings() {
        return jdbcTemplate.queryForList("SELECT * FROM bookings")
                .stream()
                .map(row -> row.entrySet().stream()
                        .filter(entry -> !PRIVATE_COLUMNS.contains(
                                entry.getKey().toLowerCase(Locale.ROOT)))
                        .collect(Collectors.toMap(
                                Map.Entry::getKey,
                                Map.Entry::getValue,
                                (first, second) -> first,
                                java.util.LinkedHashMap::new)))
                .toList();
    }
}
