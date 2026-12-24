package com.eventtracker.service;

import com.eventtracker.dto.AttendanceReport;
import com.eventtracker.dto.AttendanceReport.Row;
import java.nio.charset.StandardCharsets;

public final class AttendanceCsv {
    private AttendanceCsv() {
    }

    public static byte[] encode(AttendanceReport report) {
        StringBuilder csv = new StringBuilder(
                "\uFEFFМероприятие;Дата и время мероприятия (UTC);ФИО;Регистрация (UTC);Отметка входа (UTC);Статус\r\n"
        );
        for (Row row : report.rows()) {
            csv.append(cell(row.eventTitle())).append(';')
                    .append(row.startsAt()).append(';')
                    .append(cell(row.visitorName())).append(';')
                    .append(row.registeredAt()).append(';');
            if (row.checkedInAt() != null) {
                csv.append(row.checkedInAt()).append(";Присутствовал");
            } else {
                csv.append(";Не отмечен");
            }
            csv.append("\r\n");
        }
        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static String cell(String text) {
        String trimmed = text.stripLeading();
        if (!trimmed.isEmpty() && "=+-@".indexOf(trimmed.charAt(0)) >= 0) {
            text = "'" + text;
        }
        return "\"" + text.replace("\"", "\"\"") + "\"";
    }
}
