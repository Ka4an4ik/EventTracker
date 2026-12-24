package com.eventtracker.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "registrations")
public class Registration {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "visitor_id", nullable = false)
    private AppUser visitor;

    @Column(nullable = false, unique = true)
    private UUID ticketCode;

    @Column(nullable = false)
    private Instant registeredAt;

    private Instant checkedInAt;

    protected Registration() {
    }

    public Registration(Event event, AppUser visitor, Instant registeredAt) {
        this.event = event;
        this.visitor = visitor;
        this.ticketCode = UUID.randomUUID();
        this.registeredAt = registeredAt;
    }

    public boolean checkIn(Instant time) {
        if (checkedInAt != null) {
            return false;
        }
        checkedInAt = time;
        return true;
    }

    public Long getId() {
        return id;
    }

    public Event getEvent() {
        return event;
    }

    public AppUser getVisitor() {
        return visitor;
    }

    public UUID getTicketCode() {
        return ticketCode;
    }

    public Instant getRegisteredAt() {
        return registeredAt;
    }

    public Instant getCheckedInAt() {
        return checkedInAt;
    }
}
