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

@Entity
@Table(name = "events")
public class Event {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "organizer_id", nullable = false)
    private AppUser organizer;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(nullable = false)
    private Instant startsAt;

    @Column(nullable = false, length = 160)
    private String venue;

    @Column(nullable = false, length = 1500)
    private String description;

    @Column(nullable = false)
    private boolean published;

    protected Event() {
    }

    public Event(AppUser organizer, String title, Instant startsAt, String venue, String description) {
        this.organizer = organizer;
        update(title, startsAt, venue, description);
    }

    public void update(String title, Instant startsAt, String venue, String description) {
        this.title = title;
        this.startsAt = startsAt;
        this.venue = venue;
        this.description = description;
    }

    public void publish() {
        published = true;
    }

    public Long getId() {
        return id;
    }

    public Long getOrganizerId() {
        return organizer.getId();
    }

    public String getTitle() {
        return title;
    }

    public Instant getStartsAt() {
        return startsAt;
    }

    public String getVenue() {
        return venue;
    }

    public String getDescription() {
        return description;
    }

    public boolean isPublished() {
        return published;
    }
}
