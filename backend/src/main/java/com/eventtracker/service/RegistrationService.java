package com.eventtracker.service;

import com.eventtracker.dto.TicketDto.AttendeeView;
import com.eventtracker.dto.TicketDto.CheckInResult;
import com.eventtracker.dto.TicketDto.TicketView;
import com.eventtracker.entity.AppUser;
import com.eventtracker.entity.Event;
import com.eventtracker.entity.Registration;
import com.eventtracker.repository.EventRepository;
import com.eventtracker.repository.RegistrationRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class RegistrationService {
    private final EventRepository events;
    private final EventService eventService;
    private final RegistrationRepository registrations;

    public RegistrationService(EventRepository events, EventService eventService, RegistrationRepository registrations) {
        this.events = events;
        this.eventService = eventService;
        this.registrations = registrations;
    }

    public TicketView register(AppUser visitor, Long eventId) {
        Event event = events.lockById(eventId)
                .filter(Event::isPublished)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Мероприятие недоступно"));
        Instant now = Instant.now();
        if (!event.getStartsAt().isAfter(now)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Регистрация на мероприятие завершена");
        }
        if (registrations.existsByEventIdAndVisitorId(eventId, visitor.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "У вас уже есть билет на это мероприятие");
        }
        return TicketView.from(registrations.save(new Registration(event, visitor, now.truncatedTo(ChronoUnit.MICROS))));
    }

    @Transactional(readOnly = true)
    public List<TicketView> tickets(Long visitorId) {
        return registrations.findByVisitorIdOrderByRegisteredAtDescIdDesc(visitorId)
                .stream().map(TicketView::from).toList();
    }

    @Transactional(readOnly = true)
    public List<AttendeeView> attendees(Long organizerId, Long eventId) {
        eventService.requireOwned(organizerId, eventId);
        return registrations.findByEventIdOrderByRegisteredAtAscIdAsc(eventId)
                .stream().map(AttendeeView::from).toList();
    }

    public CheckInResult checkIn(Long organizerId, Long eventId, String code) {
        Event event = eventService.requireOwned(organizerId, eventId);
        if (!event.isPublished()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Сначала опубликуйте мероприятие");
        }
        UUID ticketCode = parseTicketCode(code.strip());
        Registration registration = registrations.findByEventIdAndTicketCode(eventId, ticketCode)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Билет не найден для выбранного мероприятия"));
        boolean created = registration.checkIn(Instant.now().truncatedTo(ChronoUnit.MICROS));
        return new CheckInResult(!created, AttendeeView.from(registration));
    }

    private UUID parseTicketCode(String code) {
        try {
            UUID uuid = UUID.fromString(code);
            if (uuid.toString().equalsIgnoreCase(code)) {
                return uuid;
            }
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Некорректный код билета", exception);
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Некорректный код билета");
    }
}
