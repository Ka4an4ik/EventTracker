package com.eventtracker.service;

import com.eventtracker.dto.AttendanceReport;
import com.eventtracker.dto.AttendanceReport.Row;
import com.eventtracker.dto.EventDto.EventView;
import com.eventtracker.repository.RegistrationRepository;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class AttendanceReportService {
    private final EventService events;
    private final RegistrationRepository registrations;

    public AttendanceReportService(EventService events, RegistrationRepository registrations) {
        this.events = events;
        this.registrations = registrations;
    }

    public AttendanceReport create(Long organizerId, Long eventId, Instant from, Instant until) {
        if (from != null && until != null && !from.isBefore(until)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Конец периода должен быть позже начала");
        }
        List<EventView> owned = eventId == null
                ? events.owned(organizerId)
                : List.of(EventView.from(events.requireOwned(organizerId, eventId)));
        List<Long> selected = owned.stream()
                .filter(event -> from == null || !event.startsAt().isBefore(from))
                .filter(event -> until == null || event.startsAt().isBefore(until))
                .map(EventView::id)
                .toList();
        if (selected.isEmpty()) {
            return new AttendanceReport(0, List.of());
        }
        List<Row> rows = registrations.findReportRows(selected);
        return new AttendanceReport(selected.size(), rows);
    }
}
