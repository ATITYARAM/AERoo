package com.aero.bookings;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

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
        List<Map<String, Object>> databaseRows =
                jdbcTemplate.queryForList("SELECT * FROM bookings");
        List<Map<String, Object>> publicRows = new ArrayList<>();

        for (Map<String, Object> databaseRow : databaseRows) {
            Map<String, Object> publicRow = new LinkedHashMap<>();
            for (Map.Entry<String, Object> column : databaseRow.entrySet()) {
                String columnName = column.getKey().toLowerCase(Locale.ROOT);
                if (!PRIVATE_COLUMNS.contains(columnName)) {
                    publicRow.put(column.getKey(), column.getValue());
                }
            }
            publicRows.add(publicRow);
        }

        return publicRows;
    }
}
