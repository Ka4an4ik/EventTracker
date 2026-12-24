package com.eventtracker.service;

import com.eventtracker.dto.EventDto.EventInput;
import com.eventtracker.dto.EventDto.EventView;
import com.eventtracker.entity.AppUser;
import com.eventtracker.entity.Event;
import com.eventtracker.repository.EventRepository;
import com.eventtracker.repository.RegistrationRepository;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class EventService {
    private final EventRepository events;
    private final RegistrationRepository registrations;

    public EventService(EventRepository events, RegistrationRepository registrations) {
        this.events = events;
        this.registrations = registrations;
    }

    @Transactional(readOnly = true)
    public List<EventView> available() {
        return events.findByPublishedTrueAndStartsAtAfterOrderByStartsAtAscIdAsc(Instant.now())
                .stream().map(EventView::from).toList();
    }

    @Transactional(readOnly = true)
    public List<EventView> owned(Long organizerId) {
        return events.findByOrganizer_IdOrderByStartsAtAscIdAsc(organizerId)
                .stream().map(EventView::from).toList();
    }

    public EventView create(AppUser organizer, EventInput input) {
        checkFuture(input.startsAt());
        Event event = new Event(
                organizer, input.title().strip(), input.startsAt(), input.venue().strip(), input.description().strip()
        );
        return EventView.from(events.save(event));
    }

    public EventView update(Long organizerId, Long eventId, EventInput input) {
        Event event = lockOwned(organizerId, eventId);
        if (!event.getStartsAt().equals(input.startsAt())) {
            checkFuture(input.startsAt());
        }
        event.update(input.title().strip(), input.startsAt(), input.venue().strip(), input.description().strip());
        return EventView.from(event);
    }

    public EventView publish(Long organizerId, Long eventId) {
        Event event = lockOwned(organizerId, eventId);
        if (!event.isPublished()) {
            checkFuture(event.getStartsAt());
            event.publish();
        }
        return EventView.from(event);
    }

    public void delete(Long organizerId, Long eventId) {
        Event event = lockOwned(organizerId, eventId);
        if (registrations.existsByEventId(eventId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "У мероприятия уже есть регистрации");
        }
        events.delete(event);
    }

    @Transactional(readOnly = true)
    public Event requireOwned(Long organizerId, Long eventId) {
        return events.findByIdAndOrganizer_Id(eventId, organizerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Мероприятие не найдено"));
    }

    private Event lockOwned(Long organizerId, Long eventId) {
        return events.lockById(eventId)
                .filter(event -> organizerId.equals(event.getOrganizerId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Мероприятие не найдено"));
    }

    private void checkFuture(Instant startsAt) {
        if (!startsAt.isAfter(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Дата мероприятия должна быть в будущем");
        }
    }
}
