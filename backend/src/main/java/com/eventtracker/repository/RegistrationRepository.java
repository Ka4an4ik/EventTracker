package com.eventtracker.repository;

import com.eventtracker.dto.AttendanceReport.Row;
import com.eventtracker.entity.Registration;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RegistrationRepository extends JpaRepository<Registration, Long> {
    boolean existsByEventId(Long eventId);

    boolean existsByEventIdAndVisitorId(Long eventId, Long visitorId);

    @EntityGraph(attributePaths = {"event", "visitor"})
    List<Registration> findByVisitorIdOrderByRegisteredAtDescIdDesc(Long visitorId);

    @EntityGraph(attributePaths = "visitor")
    List<Registration> findByEventIdOrderByRegisteredAtAscIdAsc(Long eventId);

    @Query("""
            select new com.eventtracker.dto.AttendanceReport$Row(
                event.title, event.startsAt, visitor.fullName, registration.registeredAt, registration.checkedInAt
            )
            from Registration registration join registration.event event join registration.visitor visitor
            where event.id in :eventIds
            order by event.startsAt, event.id, registration.registeredAt, registration.id
            """)
    List<Row> findReportRows(@Param("eventIds") List<Long> eventIds);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Registration> findByEventIdAndTicketCode(Long eventId, UUID ticketCode);
}
