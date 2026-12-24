package com.eventtracker.dto;

import com.eventtracker.entity.Event;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class EventDto {
    private EventDto() {
    }

    public record EventInput(
            @NotBlank(message = "Введите название мероприятия")
            @Size(max = 120, message = "Название должно содержать не более 120 символов") String title,
            @NotNull(message = "Укажите дату и время") Instant startsAt,
            @NotBlank(message = "Укажите место проведения")
            @Size(max = 160, message = "Место должно содержать не более 160 символов") String venue,
            @NotBlank(message = "Добавьте описание")
            @Size(max = 1500, message = "Описание должно содержать не более 1500 символов") String description
    ) {
    }

    public record EventView(Long id, String title, Instant startsAt, String venue, String description, boolean published) {
        public static EventView from(Event event) {
            return new EventView(
                    event.getId(), event.getTitle(), event.getStartsAt(), event.getVenue(),
                    event.getDescription(), event.isPublished()
            );
        }
    }
}
