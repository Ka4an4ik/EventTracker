package com.eventtracker.controller;

import com.eventtracker.dto.TicketDto.TicketView;
import com.eventtracker.service.AccountService;
import com.eventtracker.service.RegistrationService;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/visitor")
public class TicketController {
    private final AccountService accounts;
    private final RegistrationService registrations;

    public TicketController(AccountService accounts, RegistrationService registrations) {
        this.accounts = accounts;
        this.registrations = registrations;
    }

    @PostMapping("/events/{eventId}/registration")
    @ResponseStatus(HttpStatus.CREATED)
    public TicketView register(Principal principal, @PathVariable Long eventId) {
        return registrations.register(accounts.account(principal.getName()), eventId);
    }

    @GetMapping("/tickets")
    public List<TicketView> tickets(Principal principal) {
        return registrations.tickets(accounts.account(principal.getName()).getId());
    }
}
