package com.eventtracker.controller;

import com.eventtracker.dto.EventDto.EventInput;
import com.eventtracker.dto.EventDto.EventView;
import com.eventtracker.dto.TicketDto.AttendeeView;
import com.eventtracker.dto.TicketDto.CheckInInput;
import com.eventtracker.dto.TicketDto.CheckInResult;
import com.eventtracker.service.AccountService;
import com.eventtracker.service.EventService;
import com.eventtracker.service.RegistrationService;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/organizer/events")
public class OrganizerController {
    private final AccountService accounts;
    private final EventService events;
    private final RegistrationService registrations;

    public OrganizerController(AccountService accounts, EventService events, RegistrationService registrations) {
        this.accounts = accounts;
        this.events = events;
        this.registrations = registrations;
    }

    @GetMapping
    public List<EventView> list(Principal principal) {
        return events.owned(organizerId(principal));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EventView create(Principal principal, @Valid @RequestBody EventInput input) {
        return events.create(accounts.account(principal.getName()), input);
    }

    @GetMapping("/{eventId}")
    public EventView event(Principal principal, @PathVariable Long eventId) {
        return EventView.from(events.requireOwned(organizerId(principal), eventId));
    }

    @PutMapping("/{eventId}")
    public EventView update(Principal principal, @PathVariable Long eventId, @Valid @RequestBody EventInput input) {
        return events.update(organizerId(principal), eventId, input);
    }

    @PostMapping("/{eventId}/publish")
    public EventView publish(Principal principal, @PathVariable Long eventId) {
        return events.publish(organizerId(principal), eventId);
    }

    @DeleteMapping("/{eventId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(Principal principal, @PathVariable Long eventId) {
        events.delete(organizerId(principal), eventId);
    }

    @GetMapping("/{eventId}/attendees")
    public List<AttendeeView> attendees(Principal principal, @PathVariable Long eventId) {
        return registrations.attendees(organizerId(principal), eventId);
    }

    @PostMapping("/{eventId}/check-in")
    public CheckInResult checkIn(Principal principal, @PathVariable Long eventId, @Valid @RequestBody CheckInInput input) {
        return registrations.checkIn(organizerId(principal), eventId, input.code());
    }

    private Long organizerId(Principal principal) {
        return accounts.account(principal.getName()).getId();
    }
}
