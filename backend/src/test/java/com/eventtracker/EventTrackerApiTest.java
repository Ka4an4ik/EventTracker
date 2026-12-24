package com.eventtracker;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import com.eventtracker.entity.Event;
import com.eventtracker.repository.AppUserRepository;
import com.eventtracker.repository.EventRepository;
import com.eventtracker.repository.RegistrationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("integration")
class EventTrackerApiTest {
    private static final String PASSWORD = "eventtracker-test";
    private static final String EVENTS = "/api/organizer/events";
    private static final String REPORT = "/api/organizer/reports/attendance";

    @Autowired private MockMvc api;
    @Autowired private ObjectMapper json;
    @Autowired private AppUserRepository users;
    @Autowired private EventRepository events;
    @Autowired private RegistrationRepository registrations;
    @Autowired private PasswordEncoder passwords;

    @AfterEach
    void clearFixtures() {
        registrations.deleteAllInBatch();
        events.deleteAllInBatch();
        users.deleteAllInBatch();
    }

    @Test
    void registersWithHashedPasswordAndMaintainsSessionUntilLogout() throws Exception {
        MockHttpSession session = new MockHttpSession();
        String email = "organizer@example.test";
        Map<String, String> input = accountInput("Ирина Иванова", email.toUpperCase(java.util.Locale.ROOT), "ORGANIZER");

        expect(post("/api/auth/register").session(session), 403);
        JsonNode profile = json(mutate(post("/api/auth/register"), session, input, 201));
        assertThat(profile.path("email").asText()).isEqualTo(email);
        assertThat(profile.has("password")).isFalse();
        String hash = users.findByEmail(email).orElseThrow().getPasswordHash();
        assertThat(hash).isNotEqualTo(PASSWORD);
        assertThat(passwords.matches(PASSWORD, hash)).isTrue();
        mutate(post("/api/auth/register"), session, accountInput("Другое имя", email, "VISITOR"), 409);
        mutate(post("/api/auth/register"), session, accountInput("Имя", "invalid-address", "VISITOR"), 400);

        login(session, email, "wrong-password", 401);
        login(session, email, PASSWORD, 204);
        assertThat(json(expect(get("/api/auth/me").session(session), 200)).path("role").asText())
                .isEqualTo("ORGANIZER");
        expect(get("/api/auth/me").session(session), 200);
        mutate(post("/api/auth/logout"), session, null, 204);
        assertThat(session.isInvalid()).isTrue();
        expect(get("/api/auth/me"), 401);
    }

    @Test
    void organizerCreatesEditsPublishesAndDeletesOnlyOwnEvents() throws Exception {
        MockHttpSession organizer = account("Ирина Иванова", "one", "ORGANIZER");
        MockHttpSession other = account("Олег Орлов", "other", "ORGANIZER");
        MockHttpSession visitor = account("Анна Петрова", "visitor", "VISITOR");
        Instant time = future(2);
        String event = create(organizer, "Черновик", time);
        assertThat(json(expect(get("/api/events"), 200))).isEmpty();
        assertThat(json(expect(get(EVENTS).session(other), 200))).isEmpty();
        expect(get(event).session(other), 404);
        expect(get(EVENTS).session(visitor), 403);
        mutate(post("/api/visitor/events/" + id(event) + "/registration"), organizer, null, 403);
        mutate(put(event), other, eventInput("Чужое событие", time), 404);

        JsonNode update = json(mutate(put(event), organizer, eventInput("Открытая лекция", time), 200));
        assertThat(update.path("title").asText()).isEqualTo("Открытая лекция");
        assertThat(update.path("published").asBoolean()).isFalse();
        publish(organizer, event);
        assertThat(json(expect(get("/api/events"), 200)).get(0).path("title").asText())
                .isEqualTo("Открытая лекция");
        mutate(delete(event), other, null, 404);
        mutate(delete(event), organizer, null, 204);
        assertThat(json(expect(get("/api/events"), 200))).isEmpty();
    }

    @Test
    void rejectsPastEventsAndRegistrationAfterTheStart() throws Exception {
        MockHttpSession organizer = account("Ирина Иванова", "organizer", "ORGANIZER");
        MockHttpSession visitor = account("Анна Петрова", "visitor", "VISITOR");
        Instant past = future(-1);
        mutate(post(EVENTS), organizer, eventInput("Прошедшее", past), 400);
        Event historical = new Event(
                users.findByEmail("organizer@example.test").orElseThrow(), "Прошедшее", past, "Зал", "Описание"
        );
        historical.publish();
        events.saveAndFlush(historical);
        expect(get(EVENTS + "/" + historical.getId()).session(organizer), 200);
        assertThat(json(expect(get("/api/events"), 200))).isEmpty();
        mutate(post("/api/visitor/events/" + historical.getId() + "/registration"), visitor, null, 409);
    }

    @Test
    void assignsOneTicketAndPreservesTheFirstCheckIn() throws Exception {
        MockHttpSession organizer = account("Ирина Иванова", "organizer", "ORGANIZER");
        MockHttpSession visitor = account("Анна Петрова", "visitor", "VISITOR");
        MockHttpSession anotherVisitor = account("Иван Петров", "visitor2", "VISITOR");
        String event = create(organizer, "Лекция", future(2));
        String another = create(organizer, "Семинар", future(3));

        mutate(post(registrationPath(event)), visitor, null, 404);
        publish(organizer, event);
        publish(organizer, another);
        JsonNode ticket = json(mutate(post(registrationPath(event)), visitor, null, 201));
        String code = ticket.path("ticketCode").asText();
        assertThat(java.util.UUID.fromString(code).toString()).isEqualTo(code);
        mutate(post(registrationPath(event)), visitor, null, 409);
        assertThat(json(expect(get("/api/visitor/tickets").session(visitor), 200)).get(0).path("ticketCode").asText())
                .isEqualTo(code);
        assertThat(json(expect(get("/api/visitor/tickets").session(anotherVisitor), 200))).isEmpty();
        mutate(post(event + "/check-in"), visitor, Map.of("code", code), 403);
        mutate(post(event + "/check-in"), organizer, Map.of("code", "неверный код"), 400);
        mutate(post(another + "/check-in"), organizer, Map.of("code", code), 404);

        JsonNode first = checkIn(organizer, event, code);
        JsonNode second = checkIn(organizer, event, code);
        assertThat(first.path("alreadyCheckedIn").asBoolean()).isFalse();
        assertThat(second.path("alreadyCheckedIn").asBoolean()).isTrue();
        assertThat(first.path("attendee").path("checkedInAt").asText()).isNotBlank();
        assertThat(second.path("attendee")).isEqualTo(first.path("attendee"));
        assertThat(json(expect(get(event + "/attendees").session(organizer), 200)).get(0))
                .isEqualTo(first.path("attendee"));
        mutate(delete(event), organizer, null, 409);
    }

    @Test
    void concurrentRequestsCreateOneRegistrationAndOneCheckIn() throws Exception {
        MockHttpSession organizer = account("Ирина Иванова", "organizer", "ORGANIZER");
        MockHttpSession organizerOtherSession = loggedIn("organizer");
        MockHttpSession visitor = account("Анна Петрова", "visitor", "VISITOR");
        MockHttpSession visitorOtherSession = loggedIn("visitor");
        String event = create(organizer, "Лекция", future(2));
        publish(organizer, event);

        List<MockHttpServletResponse> attempts = together(
                () -> perform(post(registrationPath(event)), visitor, null),
                () -> perform(post(registrationPath(event)), visitorOtherSession, null)
        );
        assertThat(attempts).extracting(MockHttpServletResponse::getStatus).containsExactlyInAnyOrder(201, 409);
        String code = json(expect(get("/api/visitor/tickets").session(visitor), 200)).get(0).path("ticketCode").asText();

        List<MockHttpServletResponse> scans = together(
                () -> perform(post(event + "/check-in"), organizer, Map.of("code", code)),
                () -> perform(post(event + "/check-in"), organizerOtherSession, Map.of("code", code))
        );
        assertThat(scans).extracting(MockHttpServletResponse::getStatus).containsExactly(200, 200);
        JsonNode first = json(scans.get(0));
        JsonNode second = json(scans.get(1));
        assertThat(first.path("alreadyCheckedIn").asBoolean()).isNotEqualTo(second.path("alreadyCheckedIn").asBoolean());
        assertThat(first.path("attendee")).isEqualTo(second.path("attendee"));
        assertThat(registrations.count()).isEqualTo(1);
    }

    @Test
    void filtersReportsByEventAndPeriodAndExportsBothAttendanceStates() throws Exception {
        MockHttpSession organizer = account("Ирина Иванова", "organizer", "ORGANIZER");
        MockHttpSession other = account("Олег Орлов", "other", "ORGANIZER");
        MockHttpSession checkedIn = account("Анна Петрова", "visited", "VISITOR");
        MockHttpSession absent = account("Павел Смирнов", "absent", "VISITOR");
        Instant startsAt = future(2);
        Instant next = future(5);
        String event = create(organizer, "Открытая лекция", startsAt);
        String later = create(organizer, "Следующая лекция", next);
        String foreign = create(other, "Чужая лекция", startsAt);
        publish(organizer, event);
        publish(organizer, later);
        publish(other, foreign);
        String code = json(mutate(post(registrationPath(event)), checkedIn, null, 201)).path("ticketCode").asText();
        mutate(post(registrationPath(event)), absent, null, 201);
        mutate(post(registrationPath(later)), checkedIn, null, 201);
        mutate(post(registrationPath(foreign)), checkedIn, null, 201);
        checkIn(organizer, event, code);

        expect(get(REPORT).session(checkedIn), 403);
        expect(get(REPORT + "/csv").session(other).param("eventId", id(event)), 404);
        expect(get(REPORT).session(organizer).param("from", next.toString()).param("until", startsAt.toString()), 400);

        JsonNode all = json(expect(get(REPORT).session(organizer), 200));
        assertThat(all.path("eventCount").asInt()).isEqualTo(2);
        assertThat(all.path("rows")).hasSize(3);
        JsonNode period = json(expect(get(REPORT).session(organizer)
                .param("from", startsAt.toString()).param("until", next.toString()), 200));
        assertThat(period.path("eventCount").asInt()).isEqualTo(1);
        assertThat(period.path("rows")).hasSize(2);
        assertThat(period.path("rows").get(0).path("checkedInAt").asText()).isNotBlank();
        assertThat(period.path("rows").get(1).path("checkedInAt").isNull()).isTrue();
        assertThat(json(expect(get(REPORT).session(organizer).param("eventId", id(event)), 200))).isEqualTo(period);

        MockHttpServletResponse download = expect(get(REPORT + "/csv").session(organizer)
                .param("eventId", id(event)).param("from", startsAt.toString()), 200);
        assertThat(download.getContentType()).startsWith("text/csv");
        assertThat(download.getHeader(HttpHeaders.CONTENT_DISPOSITION)).contains("eventtracker-attendance.csv");
        assertThat(download.getContentAsString(StandardCharsets.UTF_8))
                .contains("Анна Петрова", "Павел Смирнов", "Присутствовал", "Не отмечен", startsAt.toString())
                .doesNotContain("Следующая лекция", "Чужая лекция");
    }

    private MockHttpSession account(String name, String localPart, String role) throws Exception {
        MockHttpSession session = new MockHttpSession();
        String email = localPart + "@example.test";
        mutate(post("/api/auth/register"), session, accountInput(name, email, role), 201);
        login(session, email, PASSWORD, 204);
        return session;
    }

    private MockHttpSession loggedIn(String localPart) throws Exception {
        MockHttpSession session = new MockHttpSession();
        login(session, localPart + "@example.test", PASSWORD, 204);
        return session;
    }

    private void login(MockHttpSession session, String email, String password, int status) throws Exception {
        mutate(post("/api/auth/login").param("email", email).param("password", password), session, null, status);
    }

    private Map<String, String> accountInput(String fullName, String email, String role) {
        return Map.of("fullName", fullName, "email", email, "password", PASSWORD, "role", role);
    }

    private String create(MockHttpSession organizer, String title, Instant time) throws Exception {
        JsonNode event = json(mutate(post(EVENTS), organizer, eventInput(title, time), 201));
        return EVENTS + "/" + event.path("id").asLong();
    }

    private void publish(MockHttpSession organizer, String event) throws Exception {
        mutate(post(event + "/publish"), organizer, null, 200);
    }

    private Map<String, String> eventInput(String title, Instant time) {
        return Map.of("title", title, "startsAt", time.toString(), "venue", "Зал 2", "description", "Встреча сообщества");
    }

    private Instant future(int days) {
        return Instant.now().plus(days, ChronoUnit.DAYS).truncatedTo(ChronoUnit.SECONDS);
    }

    private String id(String event) {
        return event.substring(event.lastIndexOf('/') + 1);
    }

    private String registrationPath(String event) {
        return "/api/visitor/events/" + id(event) + "/registration";
    }

    private JsonNode checkIn(MockHttpSession organizer, String event, String code) throws Exception {
        return json(mutate(post(event + "/check-in"), organizer, Map.of("code", code), 200));
    }

    private List<MockHttpServletResponse> together(
            Supplier<MockHttpServletResponse> first, Supplier<MockHttpServletResponse> second
    ) throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        var a = CompletableFuture.supplyAsync(() -> after(start, first));
        var b = CompletableFuture.supplyAsync(() -> after(start, second));
        start.countDown();
        return List.of(a.get(10, TimeUnit.SECONDS), b.get(10, TimeUnit.SECONDS));
    }

    private MockHttpServletResponse after(CountDownLatch start, Supplier<MockHttpServletResponse> request) {
        try {
            start.await();
            return request.get();
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(exception);
        }
    }

    private MockHttpServletResponse expect(MockHttpServletRequestBuilder request, int status) throws Exception {
        var response = api.perform(request).andReturn().getResponse();
        assertStatus(response, status);
        return response;
    }

    private MockHttpServletResponse mutate(
            MockHttpServletRequestBuilder request, MockHttpSession session, Object input, int status
    ) throws Exception {
        var response = perform(request, session, input);
        assertStatus(response, status);
        return response;
    }

    private MockHttpServletResponse perform(MockHttpServletRequestBuilder request, MockHttpSession session, Object input) {
        try {
            JsonNode csrf = json(expect(get("/api/auth/csrf").session(session), 200));
            request.session(session).header(csrf.path("headerName").asText(), csrf.path("token").asText());
            if (input != null) {
                request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(input));
            }
            return api.perform(request).andReturn().getResponse();
        } catch (Exception exception) {
            throw new IllegalStateException(exception);
        }
    }

    private void assertStatus(MockHttpServletResponse response, int status) throws Exception {
        assertThat(response.getStatus()).as(response.getContentAsString(StandardCharsets.UTF_8)).isEqualTo(status);
    }

    private JsonNode json(MockHttpServletResponse response) throws Exception {
        return json.readTree(response.getContentAsByteArray());
    }
}
