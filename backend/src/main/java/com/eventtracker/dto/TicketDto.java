package com.eventtracker.dto;

import com.eventtracker.dto.EventDto.EventView;
import com.eventtracker.entity.AppUser;
import com.eventtracker.entity.Registration;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class TicketDto {
    private TicketDto() {
    }

    public record TicketView(
            Long id, EventView event, String visitorName, UUID ticketCode, Instant registeredAt, Instant checkedInAt
    ) {
        public static TicketView from(Registration registration) {
            return new TicketView(
                    registration.getId(), EventView.from(registration.getEvent()), registration.getVisitor().getFullName(),
                    registration.getTicketCode(), registration.getRegisteredAt(), registration.getCheckedInAt()
            );
        }
    }

    public record AttendeeView(Long id, String fullName, String email, Instant registeredAt, Instant checkedInAt) {
        public static AttendeeView from(Registration registration) {
            AppUser visitor = registration.getVisitor();
            return new AttendeeView(
                    registration.getId(), visitor.getFullName(), visitor.getEmail(),
                    registration.getRegisteredAt(), registration.getCheckedInAt()
            );
        }
    }

    public record CheckInInput(
            @NotBlank(message = "Введите код билета")
            @Size(max = 100, message = "Проверьте код билета") String code
    ) {
    }

    public record CheckInResult(boolean alreadyCheckedIn, AttendeeView attendee) {
    }
}
