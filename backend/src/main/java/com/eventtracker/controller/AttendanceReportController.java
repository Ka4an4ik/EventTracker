package com.eventtracker.controller;

import com.eventtracker.dto.AttendanceReport;
import com.eventtracker.service.AccountService;
import com.eventtracker.service.AttendanceCsv;
import com.eventtracker.service.AttendanceReportService;
import java.security.Principal;
import java.time.Instant;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/organizer/reports/attendance")
public class AttendanceReportController {
    private final AccountService accounts;
    private final AttendanceReportService reports;

    public AttendanceReportController(AccountService accounts, AttendanceReportService reports) {
        this.accounts = accounts;
        this.reports = reports;
    }

    @GetMapping
    public AttendanceReport preview(
            Principal principal, @RequestParam(required = false) Long eventId,
            @RequestParam(required = false) Instant from, @RequestParam(required = false) Instant until
    ) {
        return reports.create(accounts.account(principal.getName()).getId(), eventId, from, until);
    }

    @GetMapping("/csv")
    public ResponseEntity<byte[]> export(
            Principal principal, @RequestParam(required = false) Long eventId,
            @RequestParam(required = false) Instant from, @RequestParam(required = false) Instant until
    ) {
        AttendanceReport report = preview(principal, eventId, from, until);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv;charset=UTF-8"))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename("eventtracker-attendance.csv").build().toString())
                .body(AttendanceCsv.encode(report));
    }
}
