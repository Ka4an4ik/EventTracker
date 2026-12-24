package com.eventtracker.repository;

import com.eventtracker.entity.Event;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EventRepository extends JpaRepository<Event, Long> {
    List<Event> findByOrganizer_IdOrderByStartsAtAscIdAsc(Long organizerId);

    List<Event> findByPublishedTrueAndStartsAtAfterOrderByStartsAtAscIdAsc(Instant now);

    Optional<Event> findByIdAndOrganizer_Id(Long id, Long organizerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select event from Event event where event.id = :id")
    Optional<Event> lockById(@Param("id") Long id);
}
