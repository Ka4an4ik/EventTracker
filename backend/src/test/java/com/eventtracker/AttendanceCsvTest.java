package com.eventtracker;

import static org.assertj.core.api.Assertions.assertThat;

import com.eventtracker.dto.AttendanceReport;
import com.eventtracker.dto.AttendanceReport.Row;
import com.eventtracker.service.AttendanceCsv;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class AttendanceCsvTest {
    private final Instant time = Instant.parse("2026-12-19T14:00:00Z");

    @Test
    void exportsCyrillicNamesAndEscapesSpreadsheetCells() {
        Row row = new Row("Лекция; зал \"А\"", time,
                "+Анна Петрова", time, null);
        String csv = new String(AttendanceCsv.encode(new AttendanceReport(1, List.of(row))), StandardCharsets.UTF_8);

        assertThat(csv).startsWith("\uFEFFМероприятие;").endsWith(";;Не отмечен\r\n");
        assertThat(csv).contains("\"Лекция; зал \"\"А\"\"\";", ";\"'+Анна Петрова\";");
    }

    @Test
    void exportsHeadersEvenWhenNoOneRegistered() {
        String csv = new String(AttendanceCsv.encode(new AttendanceReport(0, List.of())), StandardCharsets.UTF_8);

        assertThat(csv.lines()).hasSize(1);
        assertThat(csv).contains("ФИО", "Отметка входа (UTC)", "Статус");
    }
}
