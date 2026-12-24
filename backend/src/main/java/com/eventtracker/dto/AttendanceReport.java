package com.eventtracker.dto;

import java.time.Instant;
import java.util.List;

public record AttendanceReport(int eventCount, List<Row> rows) {
    public record Row(
            String eventTitle, Instant startsAt, String visitorName, Instant registeredAt, Instant checkedInAt
    ) {
    }
}
