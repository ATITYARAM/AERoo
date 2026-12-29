package com.aero.database;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Small, additive MySQL migration for the live AERO schema.
 * Existing booking rows are retained; legacy references and seats are backfilled.
 */
@Component
public class BookingSchemaInitializer implements ApplicationRunner {

    private static final String ACTIVE_STATUS_SQL = "LOWER(COALESCE(status, '')) IN ('booked', 'confirmed')";
    private final JdbcTemplate jdbc;

    public BookingSchemaInitializer(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        addColumnIfMissing("booking_reference",
                "ALTER TABLE bookings ADD COLUMN booking_reference VARCHAR(20) NULL AFTER booking_id");
        addColumnIfMissing("seat_number",
                "ALTER TABLE bookings ADD COLUMN seat_number VARCHAR(8) NULL AFTER booking_airport_id");
        addColumnIfMissing("total_amount",
                "ALTER TABLE bookings ADD COLUMN total_amount DECIMAL(10,2) NULL AFTER seat_number");

        createIndexIfMissing("idx_bookings_reference",
                "CREATE INDEX idx_bookings_reference ON bookings (booking_reference)");
        createIndexIfMissing("idx_bookings_flight_status_seat",
                "CREATE INDEX idx_bookings_flight_status_seat ON bookings (flight_id, status, seat_number)");

        jdbc.update("""
                UPDATE bookings
                SET booking_reference = CONCAT('AE', LPAD(booking_id, 8, '0'))
                WHERE booking_reference IS NULL OR booking_reference = ''
                """);

        backfillLegacySeats();

        jdbc.update("""
                UPDATE bookings b
                INNER JOIN flights f ON f.flight_id = b.flight_id
                SET b.total_amount = f.price
                WHERE b.total_amount IS NULL
                """);

        // Keep the stored counter consistent with the actual active booking rows.
        // MySQL recalculates the generated seats_available column automatically.
        jdbc.update("""
                UPDATE flights f
                SET f.occupied_seats = (
                    SELECT COUNT(*)
                    FROM bookings b
                    WHERE b.flight_id = f.flight_id
                      AND LOWER(COALESCE(b.status, '')) IN ('booked', 'confirmed')
                )
                """);
    }

    private void addColumnIfMissing(String column, String ddl) {
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*)
                FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE()
                  AND TABLE_NAME = 'bookings'
                  AND COLUMN_NAME = ?
                """, Integer.class, column);
        if (count == null || count == 0) {
            jdbc.execute(ddl);
        }
    }

    private void createIndexIfMissing(String indexName, String ddl) {
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*)
                FROM information_schema.STATISTICS
                WHERE TABLE_SCHEMA = DATABASE()
                  AND TABLE_NAME = 'bookings'
                  AND INDEX_NAME = ?
                """, Integer.class, indexName);
        if (count == null || count == 0) {
            jdbc.execute(ddl);
        }
    }

    private void backfillLegacySeats() {
        List<Map<String, Object>> flightRows = jdbc.queryForList(
                "SELECT flight_id, max_passenger_seats FROM flights");
        Map<Integer, Integer> capacities = new HashMap<>();
        for (Map<String, Object> row : flightRows) {
            capacities.put(((Number) row.get("flight_id")).intValue(),
                    ((Number) row.get("max_passenger_seats")).intValue());
        }

        Map<Integer, Set<String>> allocated = new HashMap<>();
        List<Map<String, Object>> existingSeats = jdbc.queryForList("""
                SELECT flight_id, seat_number
                FROM bookings
                WHERE seat_number IS NOT NULL AND """ + ACTIVE_STATUS_SQL);
        for (Map<String, Object> row : existingSeats) {
            int flightId = ((Number) row.get("flight_id")).intValue();
            allocated.computeIfAbsent(flightId, ignored -> new HashSet<>())
                    .add(String.valueOf(row.get("seat_number")).toUpperCase());
        }

        List<Map<String, Object>> unassigned = jdbc.queryForList("""
                SELECT booking_id, flight_id
                FROM bookings
                WHERE seat_number IS NULL AND """ + ACTIVE_STATUS_SQL + """
                ORDER BY flight_id, booked_at, booking_id
                """);

        for (Map<String, Object> row : unassigned) {
            int bookingId = ((Number) row.get("booking_id")).intValue();
            int flightId = ((Number) row.get("flight_id")).intValue();
            int capacity = capacities.getOrDefault(flightId, 0);
            if (capacity <= 0) {
                continue; // Preserve orphaned or unconfigured historic records.
            }
            Set<String> taken = allocated.computeIfAbsent(flightId, ignored -> new HashSet<>());
            String seat = nextSeat(capacity, taken);
            if (seat == null) {
                continue; // Do not fabricate a seat when the flight is already at capacity.
            }
            jdbc.update("UPDATE bookings SET seat_number = ? WHERE booking_id = ? AND seat_number IS NULL",
                    seat, bookingId);
            taken.add(seat);
        }
    }

    private String nextSeat(int capacity, Set<String> taken) {
        final String columns = "ABCDEF";
        for (int index = 0; index < capacity; index++) {
            String seat = (index / columns.length() + 1)
                    + String.valueOf(columns.charAt(index % columns.length()));
            if (!taken.contains(seat)) {
                return seat;
            }
        }
        return null;
    }
}
