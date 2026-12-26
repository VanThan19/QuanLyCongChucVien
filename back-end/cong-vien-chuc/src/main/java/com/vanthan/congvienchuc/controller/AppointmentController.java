package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.AppointmentDTO;
import com.vanthan.congvienchuc.dto.request.AppointmentDecisionRequest;
import com.vanthan.congvienchuc.service.AppointmentService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/appointments")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('HR_OFFICER', 'HR_MANAGER')")
public class AppointmentController {

    private final AppointmentService appointmentService;

    @GetMapping
    @Operation(summary = "Nhiệm kỳ của những người giữ chức vụ quản lý")
    public List<AppointmentDTO> list() {
        return appointmentService.list();
    }

    @PostMapping("/{employeeId}")
    @Operation(summary = "Ghi quyết định bổ nhiệm, bổ nhiệm lại hoặc kéo dài")
    public ResponseEntity<Void> record(@PathVariable Integer employeeId,
            @Valid @RequestBody AppointmentDecisionRequest request) {
        appointmentService.record(employeeId, request);
        return ResponseEntity.noContent().build();
    }
}
