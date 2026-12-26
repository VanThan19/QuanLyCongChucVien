package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.ReminderDTO;
import com.vanthan.congvienchuc.service.ReminderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reminders")
@RequiredArgsConstructor
@Tag(name = "Nhắc việc", description = "Nâng lương, hết hợp đồng và nghỉ hưu sắp đến hạn")
public class ReminderController {

    private final ReminderService reminderService;

    @GetMapping
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER', 'UNIT_MANAGER', 'BOARD')")
    @Operation(summary = "Danh sách việc đến hạn. Trưởng đơn vị chỉ thấy đơn vị mình")
    public ResponseEntity<List<ReminderDTO>> getReminders() {
        return ResponseEntity.ok(reminderService.getReminders());
    }
}
