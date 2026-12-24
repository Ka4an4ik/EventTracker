package com.eventtracker;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.TestPropertySource;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@TestPropertySource(properties = "management.endpoint.health.show-components=always")
class HealthEndpointTest {
    @Autowired
    private TestRestTemplate client;

    @Test
    void reportsHealthyPostgresqlConnection() {
        ResponseEntity<Health> response = client.getForEntity("/actuator/health", Health.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().status()).isEqualTo("UP");
        assertThat(response.getBody().components().db().status()).isEqualTo("UP");
    }

    record Health(String status, Components components) {
    }

    record Components(Database db) {
    }

    record Database(String status) {
    }
}
